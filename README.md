# DropScan

A Magic: The Gathering bulk scanner that plays like a loot game. Touch the orb, read the card,
and when something good comes out of the pile, the screen goes off.

## Download

**[Get the latest DropScan for Android →](https://github.com/cadence97/dropscan/releases/latest)**

1. On your Android phone, open the link and tap the `.apk` file to download it.
2. Open it. If Android asks, allow installs from your browser (one time).
3. To update later, DropScan tells you when a new version is out: install it over the top and your collection stays.

Free, with an optional short video ad after every 10 scans for 30 minutes of unlimited scanning.

## Install a test build (developers)

Pick one. Both give you an `.apk` you open on the phone. Android will ask you to allow installs from that app (browser or Files), one time.

**A. EAS Build (easiest, about 15 min, free Expo account)**
```bash
npm install
npx eas-cli@latest login
npx eas-cli@latest build -p android --profile preview
```
When it finishes, it prints a link and a QR code. Open it on your phone and tap *Install*.

**B. GitHub Actions (free, no Expo account)**
Push this folder to a GitHub repo. Then go to Actions → *android apk* → *Run workflow*.
About 15 minutes later, the APK is attached to a new pre-release on the repo's Releases page. Open that page on your phone and tap the `.apk`.

The APK is signed with a debug key, which is fine for testers. Before the Play Store, generate an upload key (EAS does this for you with `--profile production`).

## Run it in development

```bash
npm install
npx expo start      # press  a  for the Android emulator, or scan the QR with Expo Go
```

Scans are faked for testing. Each one pulls a real random card from Scryfall, so names, sets,
prices and art are all real. With no internet it falls back to a small offline pool with sample prices.
**Sanctum → "Testing: more good pulls"** makes drops show up more often. Turn it off to see real bulk odds.

## What's in it

**Scry (centre orb)**
- The orb is the scan button. Its rune ring turns slowly, speeds up while it reads a card, then flashes.
- The ledger shows net profit for the pile, plus pulled, paid and return %. Tap it to enter what the lot cost.
- **"wrong card?"** opens *Fix this scan*. Use it when a blurry frame or glare gets the card wrong.
  You can search the right name, pick the exact printing or set, switch foil or non-foil, and set condition
  (NM / LP / MP / HP / DMG, priced down accordingly). You can also toss the scan. Long-press any card in the pile does the same.
- **AUTO** keeps scanning for bulk. **FILE** saves the pile into one or more collections.

**Drops**
- Rare ($1+, adjustable), Epic, Legendary ($10+) and Mythic Jackpot ($50+).
- Each drop gets its own flavour line. Bigger drops shake the screen and buzz harder.

**5 drop celebrations** (Sanctum → Drop celebration, each with a TRY button)
- Mana Burst: all five colours pop out of the frame.
- Rune Rain: glowing runes drift down.
- Dragon's Hoard: gold coins flipping as they fall.
- Forge Sparks: an ember fountain from the bottom of the screen.
- Starfall: stars flare out and twinkle down.
- "Match the drop" picks one by tier: mana for rares, runes for epics, gold for legendaries, stars for jackpots.

**5 wizard themes** (all dark)
- Arcane Tome: lamp-black and gold leaf.
- Old Border: 90s brown stone frames, letterpress type.
- Moonwell: cold silver-blue.
- Bog Hex: swamp green and plum.
- Ember Forge: cinders and orange glass.

**Daily quests and streak**
- Each day brings 3 quests: one scanning goal plus two others, such as drops, foils, value, filing or fixing a misread. Everyone gets the same 3 on the same date, and they reset at midnight.
- The streak counts days in a row with at least one scan. It shows on the scan screen next to the Kenaz (torch) rune, and each streak day adds +10% quest XP, up to +70%.
- A toast tells you when a quest is ready. Claim it in the quest sheet for XP and a starfall.

**Price watch** (Hoard → Risers)
- Every filed card remembers its price. The app re-checks prices through Scryfall's bulk endpoint when it opens or comes back to the front, at most every 12 hours, or when you tap *Check prices now*.
- When a card rises by your threshold (+10 / 20 / 50 / 100%, and only if it's worth 50c or more), it shows up in Risers and your phone gets a local notification. The Hoard tab also gets a green dot.
- *Test spike* fakes a jump on one of your cards so you can see the whole flow in the emulator.
- Checks only run while the app is open. Checking with the app fully closed needs `expo-background-task` in a dev build.

**Set tracker** (Hoard → Sets)
- Shows how much of each set you own, counted as unique collector numbers across all collections, for example "M21 · 63%".
- Tap a set to see what you're missing, sorted by price, with the cost to finish it as singles.

**Binder view** (open any collection → Binder)
- 9-pocket pages you swipe sideways, with pocket sheen, ring holes and dashed empty slots. It follows your sort order.

**Card pictures**
- Real art comes from Scryfall's image CDN, which has a scan for practically every printed card. Pictures load on demand and are cached on the phone (expo-image, memory and disk), so a card you've seen once opens instantly, even offline. Nothing is bundled, so the app stays small. Bundling every image would be tens of GB.
- Cards without a picture (new spoilers, an offline scan, a failed download) get an "Art coming soon" frame that still shows the name, cost, type, rarity and set.
- Tap a card to open it full size, in the scanner, collection sheet, binder, decks, Oracle or set list. The full-size view shows the large scan, set and number, artist and price, and has Flip for double-faced cards and a link to the card on Scryfall.

**Prices from** (Profile → Prices from)

| Source | What the number is | Currency | Setup |
|---|---|---|---|
| **Auto** (default) | TCGplayer Market. If it has no price, falls back to Mana Pool, Card Kingdom or Cardsphere. Stays in USD | USD | none |
| TCGplayer | Market price from recent sales | USD | none (via Scryfall) |
| Cardmarket | Trend price, the EU standard | EUR € | none (via Scryfall) |
| Cardhoarder | Magic Online price | TIX | none (via Scryfall) |
| Card Kingdom | Retail price | USD | price feed |
| Card Kingdom buylist | Cash they pay you, good for "is this worth selling?" | USD | price feed |
| Cardsphere | Trade-network price | USD | price feed |
| Mana Pool | US marketplace price | USD | price feed |

Every card keeps all of its sources, so switching is instant and reprices the pile, collections, decks and price watch.
Money shows in the source's currency ($, €, tix).

*Price feed setup (free, one time):* push this project to GitHub and enable Pages (Settings → Pages → Source: GitHub Actions).
`.github/workflows/prices.yml` then runs `server/build-prices.mjs` every day. The script streams MTGJSON's AllIdentifiers and AllPricesToday files and writes 256 small shards (about 25 KB each).
Paste `https://<you>.github.io/<repo>/` into Profile → Prices from → Price feed URL. The app only downloads the shards for cards you own, once a day.
Star City Games and eBay aren't included because neither publishes free price data.

**Tabs**
The bottom bar uses plain names: Collection, Decks, Scan, Ask AI, Profile. The wizard names (The Hoard, Deck Forge, Scry, The Oracle, Sanctum) appear in the screen titles.
A welcome tour explains each tab on first launch (Profile → *Show the welcome tour again*), and press-and-hold on any tab shows a one-line reminder.

**Sound**
- Every sound is original, synthesised from scratch by `tools/make-sfx.py` (about 110 KB in total, so there are no licensing worries).
- Sounds:
  - Scan: a rising magical charge.
  - Bulk: a soft card snap.
  - Rare: a two-note glass chime.
  - Epic: a four-note rising arpeggio with shimmer.
  - Legendary: a low gong, a bright arpeggio and falling coins.
  - Mythic Jackpot: a swelling chord with cascading bells.
  - Also a quest-claim sparkle, a "mana refill" after the ad, and optional tab clicks.
- Sounds mix with your music instead of pausing it, and stay quiet when the phone is on silent.
- Profile → Sound: on/off, tab clicks, Quiet/Normal/Loud, and a ▶ preview for every drop.

**Feel**
- The price rolls up from $0 as the card lands, and the Net and Pulled figures roll to their new totals.
- A "+$x.xx" pops off the ledger for each card, in the drop's colour.
- A rarity-coloured bloom with light rays opens behind drops.
- Screens fade in when you switch tabs.

**Other tabs**
- **Hoard:** collections. Sort, search, and export as a Moxfield/ManaBox list or as CSV.
- **Decks:** build from cards you own, with copy limits per format, mana curve, colours, and a "you're short X cards" warning. Export the list.
- **Oracle:** AI chat, see below.
- **Sanctum:** rank, themes, celebrations, plan, scanning settings, and the AI key.

The tab icons are hand-inked SVGs: a clasped grimoire (Collection), a fan of cards (Decks), a crystal ball (Scan), a seeing eye (Ask AI) and a wizard's hat (Profile).
The only orb on screen is the scan button. It floats, its motes orbit, the summoning circle behind the frame lights up while it reads, and a shockwave and flash play when the card appears.
The type is Cinzel and IM Fell English for headings and flavour text, and Alegreya Sans for body text. A light paper grain sits under every screen.

## Free AI (the Oracle)

The Oracle always works for card lookups. Put a name in `[[double brackets]]` and it pulls the real oracle text, price, legality and rulings from Scryfall at no cost.

To wake up the full AI, pick one:

1. **Quick test (2 minutes):** get a free Gemini API key at https://aistudio.google.com.
   Paste it in **Sanctum → The Oracle → Gemini key**. Default model: `gemini-3.5-flash-lite`.
   The key is stored on the phone, so don't use this in a public release.
2. **For release:** deploy the Worker. It's free on Cloudflare's plan and keeps the key off the phone.
   ```bash
   cd server
   npx wrangler login
   npx wrangler deploy
   npx wrangler secret put GEMINI_API_KEY
   ```
   Paste the printed `https://dropscan-oracle.<you>.workers.dev` URL into **Oracle server URL**.
   Groq or OpenRouter work too. See the comments in `server/wrangler.toml`.

## Going to production

| Piece | Now | Swap in |
|---|---|---|
| Recognition | Random Scryfall card | Steps are in `src/services/scanner.ts`: vision-camera frame → ML Kit OCR (free, on-device) → read the bottom line `0123/0287 R MKM` → exact printing lookup. On old cards, read the title instead. Keep *Fix this scan* for misses. |
| Ads | `AdModal.tsx` (15 s mock) | `react-native-google-mobile-ads` RewardedAd. Needs `npx expo run:android`. |
| Pro | Toggle | RevenueCat or Play Billing |

Gating constants are in `src/store.ts`: `FREE_SCANS = 10`, `UNLIMITED_MS = 30 min`, `AD_SECONDS = 15`.

Card data © Scryfall. Magic: The Gathering © Wizards of the Coast. Unofficial fan content.

## Test-build checklist

Works now:
- Fake scans pull real cards (name, set, rarity, price, art) from Scryfall.
- Five themes and five drop celebrations.
- Collections with binder view, set tracker and price watch.
- Decks, daily quests and streak.
- Price sources (Auto plus three built-in).
- Fixing a wrong scan, the full-size card viewer with Flip for double-faced cards, and export.
- Oracle card lookups, with a Gemini key for full AI.

Still mocked, by design for testing:
- Card recognition (random cards).
- The 15-second ad.
- The Pro purchase toggle.

Needs your setup:
- Gemini key or Worker URL for the AI.
- GitHub Pages for the extra price feed.

Safety net: an error screen ("The spell fizzled") replaces any crash, and your collections stay saved.

## Release signing

Builds use your own upload key when these four GitHub Actions secrets exist: `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`.
- **With the key:** the release is `DropScan-<version>-build<n>.apk` plus an `.aab` for Google Play.
- **Without it:** the public debug key is used and the release is marked as a test build.
- `plugins/with-release-signing.js` wires this into the generated Gradle file.
- **Key safety:** keep the keystore out of the repo. If it's lost, Play App Signing lets Google reset the upload key.

## Pro

`src/config/pro.ts` → `PRO_FOR_SALE = false`: the Go Pro buttons show "coming soon" until Google Play Billing is set up, so nobody can turn ads off for free.

## Ads (rewarded video)

DropScan uses **Google AdMob rewarded ads** (`react-native-google-mobile-ads` v17).
- **The flow:** after 10 free scans, the app offers *"Watch one short video ad (up to 30 seconds) for 30 minutes of unlimited scanning"*, with **Watch ad / Go Pro / Not now**.
  - The reward only counts if the ad is watched to the end.
  - If no ad is available, the user gets 10 scans instead of being locked out.
- **Consent:** Google's consent form (UMP) runs before ads start, and only shows where the law requires it (EEA, UK, Switzerland). Profile shows **Ad privacy choices** for those users.
- **Live:** DropScan app `ca-app-pub-3629300264533392~6892266152`, rewarded unit `ca-app-pub-3629300264533392/2016535968`. **Developer phone:** Profile → tap the version line 7 times to switch that phone to test ads (never view or tap your own live ads). **Test mode:** `USE_TEST_ADS = true` uses Google’s test units, which always show a "Test Ad" and never pay. Expo Go and web show a 15-second practice ad instead.

**Going live**
1. Create an AdMob account and add an app (Android). Put its App ID in `app.json` → `react-native-google-mobile-ads.androidAppId`.
2. Create a **Rewarded** ad unit (reward: 30 × "minutes") and paste its ID in `src/config/ads.ts`. Set `USE_TEST_ADS = false`.
3. Add `app-ads.txt` to the website listed on your store page (AdMob gives you the line to add).
4. In Play Console, mark "Contains ads" and declare the Advertising ID in Data safety.
5. Later, for more money: turn on **AdMob mediation** with AppLovin, Unity Ads, Liftoff and Meta. Each needs its adapter in the build.

## Real scanning (camera → card)

- **Hands-free:** hold a card in the frame. About once a second DropScan takes a silent photo (about 2 MP, picked from the camera's sizes so it stays fast) and hands it to the local native module `modules/dropscan-vision`:
  1. **Finds the card:** `CardFinder.java` looks for four straight edges with a card's 63:88 shape (tilt up to about 5°), in about 10 ms. Lines inside the card (art box, text box) fail the shape test, and an outward pass moves the outline from the inner frame line to the real edge.
  2. **Reads the text:** ML Kit reads every line on the card with its position (free, offline, nothing uploaded).
  3. **Places each line on the card** (`src/scan/layout.ts`): the top line on the left is the name, and the bottom 15% gives set code, collector number and artist. If text sits outside the outline, the outline is wrong and is thrown away; the fixed guide frame is used instead.
  4. **Samples the border colour** just inside the left and right edges (white / black).
- **Matching:**
  - Set code + collector number (2015+ cards) → one exact Scryfall lookup, checked against the title. Accepted from a single look.
  - Otherwise the title → fuzzy name match, then the printing that fits the artist, © year and **white/black border** (sampled from the card's edge) best. Name-only reads must agree twice in a row.
- **The outline:** a blue outline hugs the card it found and glides with it as you move: dashed while reading, solid with the card's name once it's locked. Hints show when the card is too far away or blurry. The same card isn't added twice in a row, but take it away and bring another copy and it counts again.
- **Orb tap:** forces a read right now, and adds it even if it's the same card.
- **Tests:** `tools/test-parse.ts`, `tools/test-match.ts` and `tools/test-layout.ts` run on every build. The edge finder was tuned on 240 synthetic photos (black, white and silver borders; wood, carpet, playmat and plain tables; tilt, blur, noise, uneven light). Its outline was within 6% of the true edge on 97% of them, with no false finds on empty frames.
- **Foil:** can't be told apart reliably by a phone camera yet, so it defaults to non-foil (tap to change).
