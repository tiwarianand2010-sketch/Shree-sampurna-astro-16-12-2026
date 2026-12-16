/**
 * Modular Rewarded Video Ad integration for AI Astrologer credits.
 * - Uses @capacitor-community/admob automatically when running inside an Android Capacitor shell.
 * - Falls back cleanly to a 5-second simulated "Ad Preview" countdown in standard web browsers & AI Studio preview.
 */

export const REWARDED_AD_UNIT_ID = 'ca-app-pub-3940256099942544/5224354917'; // Placeholder Google test ID; replace with production AdMob unit ID

export const WEB_AD_PREVIEW_SECONDS = 5;

interface CapacitorAdMobHandle {
  remove?: () => Promise<void>;
}

interface CapacitorAdMobPlugin {
  initialize?: (options?: Record<string, unknown>) => Promise<void>;
  prepareRewardVideoAd: (options: { adId: string; isTesting?: boolean }) => Promise<unknown>;
  showRewardVideoAd: () => Promise<unknown>;
  addListener: (
    eventName: string,
    listenerFunc: (info: Record<string, unknown>) => void
  ) => Promise<CapacitorAdMobHandle> | CapacitorAdMobHandle;
}

interface CapacitorGlobal {
  isNativePlatform?: () => boolean;
  getPlatform?: () => string;
  Plugins?: {
    AdMob?: CapacitorAdMobPlugin;
  };
}

export type RewardedAdOutcome =
  | { status: 'rewarded'; source: 'admob' | 'web-preview'; rewardAmount: 1 }
  | { status: 'use-web-preview' }
  | { status: 'cancelled' }
  | { status: 'failed'; message: string };

function getCapacitorAdMobPlugin(): CapacitorAdMobPlugin | null {
  if (typeof window === 'undefined') return null;
  const cap = (window as unknown as { Capacitor?: CapacitorGlobal }).Capacitor;
  if (!cap) return null;
  const isNative = typeof cap.isNativePlatform === 'function' ? cap.isNativePlatform() : false;
  if (!isNative) return null;
  const admob = cap.Plugins?.AdMob;
  if (
    !admob ||
    typeof admob.prepareRewardVideoAd !== 'function' ||
    typeof admob.showRewardVideoAd !== 'function' ||
    typeof admob.addListener !== 'function'
  ) {
    return null;
  }
  return admob;
}

export function isNativeAdMobAvailable(): boolean {
  return Boolean(getCapacitorAdMobPlugin());
}

/**
 * Attempts to show a native Capacitor AdMob Rewarded Video Ad.
 * Grants +1 credit ONLY when the native AdMob reward callback fires.
 * If Capacitor/AdMob is unavailable (web browser / AI Studio preview),
 * returns `{ status: 'use-web-preview' }` so the UI displays the 5-second countdown modal cleanly.
 */
export async function triggerRewardedAd(): Promise<RewardedAdOutcome> {
  const admob = getCapacitorAdMobPlugin();
  if (!admob) {
    return { status: 'use-web-preview' };
  }

  const handles: CapacitorAdMobHandle[] = [];
  const cleanup = async () => {
    await Promise.all(
      handles.map((h) => (typeof h?.remove === 'function' ? h.remove().catch(() => {}) : Promise.resolve()))
    );
  };

  try {
    if (typeof admob.initialize === 'function') {
      await admob.initialize({ initializeForTesting: false }).catch(() => {});
    }

    let rewarded = false;
    let resolved = false;

    return await new Promise<RewardedAdOutcome>(async (resolve) => {
      const finish = async (outcome: RewardedAdOutcome) => {
        if (resolved) return;
        resolved = true;
        await cleanup();
        resolve(outcome);
      };

      const rewardHandle = await Promise.resolve(
        admob.addListener('onRewardedVideoAdReward', () => {
          rewarded = true;
        })
      );
      if (rewardHandle) handles.push(rewardHandle);

      const dismissHandle = await Promise.resolve(
        admob.addListener('onRewardedVideoAdDismissed', () => {
          if (rewarded) {
            void finish({ status: 'rewarded', source: 'admob', rewardAmount: 1 });
          } else {
            void finish({ status: 'cancelled' });
          }
        })
      );
      if (dismissHandle) handles.push(dismissHandle);

      const failHandle = await Promise.resolve(
        admob.addListener('onRewardedVideoAdFailedToLoad', (err) => {
          const msg = typeof err?.message === 'string' ? err.message : 'Ad failed to load';
          void finish({ status: 'failed', message: msg });
        })
      );
      if (failHandle) handles.push(failHandle);

      await admob.prepareRewardVideoAd({
        adId: REWARDED_AD_UNIT_ID,
      });
      await admob.showRewardVideoAd();
    });
  } catch (err) {
    await cleanup();
    return {
      status: 'failed',
      message: err instanceof Error ? err.message : 'Unable to show rewarded ad',
    };
  }
}
