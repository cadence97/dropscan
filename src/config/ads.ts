import { Platform } from 'react-native';

/**
 * Ad settings. Until you have your own AdMob account, these are Google's
 * official TEST ids: they always fill with a sample "Test Ad" and never pay.
 *
 * Going live:
 *   1. admob.google.com → Apps → Add app (Android, "not yet published" is fine)
 *   2. Copy the App ID (ca-app-pub-XXXX~YYYY) into app.json → plugins →
 *      react-native-google-mobile-ads → androidAppId
 *   3. Ad units → Add → Rewarded. Reward: 30 "minutes". Copy its id here.
 *   4. Set USE_TEST_ADS to false and push. Never tap your own live ads.
 */
export const USE_TEST_ADS = true;

// Google's published test units (safe to ship in test builds)
const TEST_REWARDED = Platform.select({
  android: 'ca-app-pub-3940256099942544/5224354917',
  ios: 'ca-app-pub-3940256099942544/1712485313',
  default: '',
});

const LIVE_REWARDED = Platform.select({
  android: '', // ← your Android rewarded ad unit id
  ios: '', // ← your iOS rewarded ad unit id
  default: '',
});

export const REWARDED_UNIT = USE_TEST_ADS || !LIVE_REWARDED ? TEST_REWARDED : LIVE_REWARDED;

/** What one ad buys. Shown to the user before they choose to watch (AdMob policy). */
export const REWARD_MINUTES = 30;
/** If no ad can be found, we don't lock people out: they get a few scans instead. */
export const NO_FILL_GRACE_SCANS = 10;
