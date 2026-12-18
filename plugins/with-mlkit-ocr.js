// Ask Google Play services to download ML Kit's text-recognition model when the
// app is installed, so the very first scan doesn't wait for a download.
const { withAndroidManifest, AndroidConfig } = require('expo/config-plugins');

module.exports = function withMlkitOcr(config) {
  return withAndroidManifest(config, (c) => {
    const app = AndroidConfig.Manifest.getMainApplicationOrThrow(c.modResults);
    AndroidConfig.Manifest.addMetaDataItemToMainApplication(app, 'com.google.mlkit.vision.DEPENDENCIES', 'ocr');
    return c;
  });
};
