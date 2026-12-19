package expo.modules.dropscanvision

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Color
import android.graphics.Matrix
import android.media.ExifInterface
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.text.TextRecognition
import com.google.mlkit.vision.text.latin.TextRecognizerOptions
import expo.modules.kotlin.Promise
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

/**
 * One call per camera photo:
 *  1. crop the photo to what the viewfinder actually shows (the preview is "cover" scaled),
 *  2. find the card's four corners (CardFinder, ~10 ms),
 *  3. sample the border colour just inside the card's left and right edges,
 *  4. read every line of text with ML Kit, each with its box.
 * Everything comes back in viewfinder pixels so the app can draw the outline directly.
 */
class DropScanVisionModule : Module() {
  private val recognizer by lazy { TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS) }
  private var crashFile: File? = null
  private var bootFile: File? = null

  override fun definition() = ModuleDefinition {
    Name("DropScanVision")

    Constants("isSupported" to true)

    // Crash recorder: if the app ever dies, keep the reason so the next start can show it.
    OnCreate {
      val ctx = appContext.reactContext?.applicationContext ?: return@OnCreate
      crashFile = File(ctx.filesDir, "dropscan-last-crash.txt")
      bootFile = File(ctx.filesDir, "dropscan-booting")
      val prev = Thread.getDefaultUncaughtExceptionHandler()
      if (prev !is CrashSaver) Thread.setDefaultUncaughtExceptionHandler(CrashSaver(crashFile!!, prev))
    }

    /** At start-up: the saved crash report (if any), then marks this start as in progress. */
    Function("bootCheck") {
      var report: String? = null
      try {
        val c = crashFile
        if (c != null && c.exists()) {
          report = c.readText()
          c.delete()
        } else if (bootFile?.exists() == true) {
          report = "DropScan closed during its last start-up, without an error message (likely a native crash)."
        }
        bootFile?.writeText(System.currentTimeMillis().toString())
      } catch (_: Throwable) {}
      report
    }

    /** The app has been up for a while: that start went fine. */
    Function("bootOk") {
      try { bootFile?.delete() } catch (_: Throwable) {}
      true
    }

    /** JavaScript fatal errors are written here synchronously, before the app closes. */
    Function("saveCrash") { text: String ->
      try { crashFile?.writeText(text.take(8000)) } catch (_: Throwable) {}
      true
    }

    AsyncFunction("analyze") { uri: String, finderW: Double, finderH: Double, promise: Promise ->
      val t0 = System.currentTimeMillis()
      val toFree = ArrayList<Bitmap>()
      fun free() = toFree.forEach { if (!it.isRecycled) it.recycle() }
      try {
        val path = uri.removePrefix("file://")
        val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
        BitmapFactory.decodeFile(path, bounds)
        if (bounds.outWidth <= 0 || finderW <= 0 || finderH <= 0) throw IllegalArgumentException("Unreadable photo")
        var sample = 1
        while (max(bounds.outWidth, bounds.outHeight) / (sample * 2) >= 1600) sample *= 2
        var bmp = BitmapFactory.decodeFile(path, BitmapFactory.Options().apply { inSampleSize = sample })
          ?: throw IllegalArgumentException("Could not decode photo")
        toFree.add(bmp)
        val deg = when (ExifInterface(path).getAttributeInt(ExifInterface.TAG_ORIENTATION, ExifInterface.ORIENTATION_NORMAL)) {
          ExifInterface.ORIENTATION_ROTATE_90 -> 90f
          ExifInterface.ORIENTATION_ROTATE_180 -> 180f
          ExifInterface.ORIENTATION_ROTATE_270 -> 270f
          else -> 0f
        }
        if (deg != 0f) {
          bmp = Bitmap.createBitmap(bmp, 0, 0, bmp.width, bmp.height, Matrix().apply { postRotate(deg) }, true)
          toFree.add(bmp)
        }

        // the part of the photo under the viewfinder
        val W = bmp.width
        val H = bmp.height
        val s = max(finderW / W, finderH / H)
        val vw = min(W, (finderW / s).roundToInt()).coerceAtLeast(16)
        val vh = min(H, (finderH / s).roundToInt()).coerceAtLeast(16)
        val vx = ((W - vw) / 2).coerceAtLeast(0)
        val vy = ((H - vh) / 2).coerceAtLeast(0)
        val vis = Bitmap.createBitmap(bmp, vx, vy, vw, vh)
        toFree.add(vis)
        val toFinder = finderW / vw // visible-photo px -> viewfinder px

        // 2. the card's corners, found on a small grey copy
        val sw = 240
        val sh = max(16, (vh.toDouble() * sw / vw).roundToInt())
        val small = Bitmap.createScaledBitmap(vis, sw, sh, true)
        toFree.add(small)
        val px = IntArray(sw * sh)
        small.getPixels(px, 0, sw, 0, 0, sw, sh)
        val grey = IntArray(sw * sh) { i ->
          val c = px[i]
          (Color.red(c) * 54 + Color.green(c) * 183 + Color.blue(c) * 19) shr 8
        }
        val quad = CardFinder.find(grey, sw, sh)
        val smallToFinder = finderW / sw

        // 3. border colour, sampled a little inside the left and right sides
        var border: List<Int>? = null
        if (quad != null) {
          var r = 0L; var g = 0L; var b = 0L; var n = 0
          for (side in 0..1) {
            val u = if (side == 0) 0.022 else 0.978
            for (k in 0..10) {
              val v = 0.25 + 0.05 * k
              val x = bilerp(quad, u, v, 0).roundToInt()
              val y = bilerp(quad, u, v, 1).roundToInt()
              if (x in 0 until sw && y in 0 until sh) {
                val c = px[y * sw + x]
                r += Color.red(c); g += Color.green(c); b += Color.blue(c); n++
              }
            }
          }
          if (n > 0) border = listOf((r / n).toInt(), (g / n).toInt(), (b / n).toInt())
        }

        // 4. text: read just the card (plus a margin) when we found it, else the whole view
        var ox = 0
        var oy = 0
        var ow = vw
        var oh = vh
        if (quad != null) {
          val k = vw.toDouble() / sw
          val xs = doubleArrayOf(quad[0], quad[2], quad[4], quad[6]).map { it * k }
          val ys = doubleArrayOf(quad[1], quad[3], quad[5], quad[7]).map { it * k }
          val mx = (xs.max() - xs.min()) * 0.06
          val my = (ys.max() - ys.min()) * 0.05
          ox = (xs.min() - mx).roundToInt().coerceIn(0, vw - 16)
          oy = (ys.min() - my).roundToInt().coerceIn(0, vh - 16)
          ow = ((xs.max() + mx).roundToInt() - ox).coerceIn(16, vw - ox)
          oh = ((ys.max() + my).roundToInt() - oy).coerceIn(16, vh - oy)
        }
        val ocrBmp = if (ox == 0 && oy == 0 && ow == vw && oh == vh) vis else Bitmap.createBitmap(vis, ox, oy, ow, oh).also { toFree.add(it) }

        recognizer.process(InputImage.fromBitmap(ocrBmp, 0))
          .addOnSuccessListener { text ->
            val lines = ArrayList<Map<String, Any>>()
            for (block in text.textBlocks) {
              for (line in block.lines) {
                val bb = line.boundingBox ?: continue
                lines.add(
                  mapOf(
                    "t" to line.text,
                    "x" to (ox + bb.left) * toFinder,
                    "y" to (oy + bb.top) * toFinder,
                    "w" to bb.width() * toFinder,
                    "h" to bb.height() * toFinder
                  )
                )
              }
            }
            val out = HashMap<String, Any?>()
            out["lines"] = lines
            out["card"] = quad?.let { q -> (0 until 8).map { q[it] * smallToFinder } + q[8] }
            out["border"] = border
            out["ms"] = System.currentTimeMillis() - t0
            free()
            promise.resolve(out)
          }
          .addOnFailureListener { e ->
            free()
            promise.reject(CodedException("OCR_FAILED", e.message ?: "Text reading failed", e))
          }
      } catch (e: Throwable) {
        free()
        promise.reject(CodedException("ANALYZE_FAILED", e.message ?: "Could not analyse photo", e))
      }
    }
  }

  /** Point at (u, v) inside the card quad (tl, tr, br, bl), coordinate 0 = x, 1 = y. */
  private fun bilerp(q: DoubleArray, u: Double, v: Double, c: Int): Double {
    val top = q[0 + c] + (q[2 + c] - q[0 + c]) * u
    val bot = q[6 + c] + (q[4 + c] - q[6 + c]) * u
    return top + (bot - top) * v
  }
}

private class CrashSaver(val file: File, val prev: Thread.UncaughtExceptionHandler?) : Thread.UncaughtExceptionHandler {
  override fun uncaughtException(t: Thread, e: Throwable) {
    try {
      file.writeText("Native crash on thread ${t.name}\n" + e.stackTraceToString().take(7000))
    } catch (_: Throwable) {}
    prev?.uncaughtException(t, e)
  }
}
