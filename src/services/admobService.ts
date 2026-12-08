import { Capacitor } from '@capacitor/core';
import {
  AdMob,
  BannerAdPluginEvents,
  BannerAdPosition,
  BannerAdSize,
  InterstitialAdPluginEvents,
  RewardAdPluginEvents,
} from '@capacitor-community/admob';

/**
 * Official Google AdMob Android Test Ad Unit IDs.
 * Replace these with your production IDs before Play Store release.
 */
export const ADMOB_TEST_IDS = {
  INTERSTITIAL: 'ca-app-pub-3940256099942544/1033173712',
  REWARDED: 'ca-app-pub-3940256099942544/5224354917',
  BANNER: 'ca-app-pub-3940256099942544/9214589741',
} as const;

class AdMobService {
  private initialized = false;
  private initPromise: Promise<void> | null = null;
  private bannerCreated = false;
  private bannerVisible = false;
  private interstitialReady = false;
  private rewardedReady = false;

  public isNative(): boolean {
    return Capacitor.isNativePlatform();
  }

  public async initialize(): Promise<void> {
    if (!this.isNative()) return;
    if (this.initialized) return;
    if (this.initPromise) return this.initPromise;

    this.initPromise = (async () => {
      try {
        await AdMob.initialize({
          initializeForTesting: true,
        });
        this.initialized = true;
        AdMob.addListener(BannerAdPluginEvents.FailedToLoad, () => {
          this.bannerCreated = false;
          this.bannerVisible = false;
        }).catch(() => {});
        // Give Google Mobile Ads SDK a moment to finish background init before first preload
        await new Promise((r) => setTimeout(r, 400));
        this.preloadInterstitial().catch(() => {});
        this.preloadRewarded().catch(() => {});
      } catch (err) {
        console.warn('[AdMob] Initialization failed:', err);
      }
    })();

    return this.initPromise;
  }

  public async showAdaptiveBanner(): Promise<void> {
    if (!this.isNative()) return;
    await this.initialize();
    if (this.bannerVisible) return;

    try {
      if (this.bannerCreated) {
        await AdMob.resumeBanner();
        this.bannerVisible = true;
        return;
      }
      await AdMob.showBanner({
        adId: ADMOB_TEST_IDS.BANNER,
        adSize: BannerAdSize.ADAPTIVE_BANNER,
        position: BannerAdPosition.BOTTOM_CENTER,
        margin: 0,
        isTesting: true,
      });
      this.bannerCreated = true;
      this.bannerVisible = true;
    } catch (err) {
      this.bannerCreated = false;
      this.bannerVisible = false;
      console.warn('[AdMob] Failed to show banner:', err);
    }
  }

  public async hideBanner(): Promise<void> {
    if (!this.isNative() || !this.bannerCreated || !this.bannerVisible) return;
    try {
      await AdMob.hideBanner();
      this.bannerVisible = false;
    } catch (err) {
      console.warn('[AdMob] Failed to hide banner:', err);
    }
  }

  public async preloadInterstitial(): Promise<void> {
    if (!this.isNative()) return;
    await this.initialize();
    try {
      await AdMob.prepareInterstitial({
        adId: ADMOB_TEST_IDS.INTERSTITIAL,
        isTesting: true,
      });
      this.interstitialReady = true;
    } catch (err) {
      this.interstitialReady = false;
      console.warn('[AdMob] Interstitial preload failed:', err);
    }
  }

  public async showInterstitial(): Promise<boolean> {
    if (!this.isNative()) return false;
    await this.initialize();

    if (!this.interstitialReady) {
      await this.preloadInterstitial();
    }
    if (!this.interstitialReady) return false;

    return new Promise<boolean>(async (resolve) => {
      let settled = false;
      const finish = async (shown: boolean) => {
        if (settled) return;
        settled = true;
        this.interstitialReady = false;
        dismissHandle?.remove().catch(() => {});
        failHandle?.remove().catch(() => {});
        // Preload next interstitial in the background
        this.preloadInterstitial().catch(() => {});
        resolve(shown);
      };

      const dismissHandle = await AdMob.addListener(
        InterstitialAdPluginEvents.Dismissed,
        () => {
          finish(true);
        }
      );
      const failHandle = await AdMob.addListener(
        InterstitialAdPluginEvents.FailedToShow,
        () => {
          finish(false);
        }
      );

      try {
        await AdMob.showInterstitial();
      } catch (err) {
        console.warn('[AdMob] Failed to show interstitial:', err);
        finish(false);
      }
    });
  }

  public async preloadRewarded(): Promise<void> {
    if (!this.isNative()) return;
    await this.initialize();
    try {
      await AdMob.prepareRewardVideoAd({
        adId: ADMOB_TEST_IDS.REWARDED,
        isTesting: true,
      });
      this.rewardedReady = true;
    } catch (err) {
      this.rewardedReady = false;
      console.warn('[AdMob] Rewarded ad preload failed:', err);
    }
  }

  /**
   * Shows a Rewarded Video Ad on native platforms.
   * Resolves `true` if the user earned the reward, `false` if skipped/failed/web.
   */
  public async showRewarded(): Promise<{ shown: boolean; rewarded: boolean; error?: string }> {
    if (!this.isNative()) {
      return { shown: false, rewarded: false };
    }
    await this.initialize();

    if (!this.rewardedReady) {
      await this.preloadRewarded();
    }
    if (!this.rewardedReady) {
      // One quick retry in case MobileAds SDK just finished initializing
      await new Promise((r) => setTimeout(r, 600));
      await this.preloadRewarded();
    }
    if (!this.rewardedReady) {
      return { shown: false, rewarded: false, error: 'Rewarded ad failed to load. Check internet connection.' };
    }

    return new Promise<{ shown: boolean; rewarded: boolean; error?: string }>(async (resolve) => {
      let earned = false;
      let settled = false;

      const finish = (shown: boolean) => {
        if (settled) return;
        settled = true;
        this.rewardedReady = false;
        rewardHandle?.remove().catch(() => {});
        dismissHandle?.remove().catch(() => {});
        failHandle?.remove().catch(() => {});
        // Preload next rewarded ad
        this.preloadRewarded().catch(() => {});
        resolve({ shown, rewarded: earned });
      };

      const rewardHandle = await AdMob.addListener(
        RewardAdPluginEvents.Rewarded,
        () => {
          earned = true;
        }
      );
      const dismissHandle = await AdMob.addListener(
        RewardAdPluginEvents.Dismissed,
        () => {
          finish(true);
        }
      );
      const failHandle = await AdMob.addListener(
        RewardAdPluginEvents.FailedToShow,
        () => {
          finish(false);
        }
      );

      try {
        const rewardItem = await AdMob.showRewardVideoAd();
        if (rewardItem && (rewardItem.amount > 0 || Boolean(rewardItem.type))) {
          earned = true;
        }
      } catch (err) {
        console.warn('[AdMob] Failed to show rewarded ad:', err);
        finish(false);
      }
    });
  }
}

export const admobService = new AdMobService();
