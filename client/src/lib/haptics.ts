import { Capacitor } from '@capacitor/core';

export type HapticEvent = 'move' | 'capture' | 'check' | 'error' | 'success';

type HapticsModule = {
  Haptics: {
    impact: (opts: { style: 'LIGHT' | 'MEDIUM' | 'HEAVY' }) => Promise<void>;
    notification: (opts: { type: 'SUCCESS' | 'WARNING' | 'ERROR' }) => Promise<void>;
  };
  ImpactStyle: { Light: 'LIGHT'; Medium: 'MEDIUM'; Heavy: 'HEAVY' };
  NotificationType: { Success: 'SUCCESS'; Warning: 'WARNING'; Error: 'ERROR' };
};

let hapticsModPromise: Promise<HapticsModule | null> | null = null;

function loadCapacitorHaptics(): Promise<HapticsModule | null> {
  if (!Capacitor.isNativePlatform()) return Promise.resolve(null);
  if (!hapticsModPromise) {
    hapticsModPromise = import('@capacitor/haptics')
      .then((m) => m as unknown as HapticsModule)
      .catch(() => null);
  }
  return hapticsModPromise;
}

export function triggerHaptic(event: HapticEvent, enabled = true): void {
  if (!enabled || typeof window === 'undefined') return;

  if (Capacitor.isNativePlatform()) {
    void loadCapacitorHaptics().then((mod) => {
      if (!mod) return;
      try {
        if (event === 'move') void mod.Haptics.impact({ style: mod.ImpactStyle.Light });
        else if (event === 'capture') void mod.Haptics.impact({ style: mod.ImpactStyle.Medium });
        else if (event === 'check') void mod.Haptics.impact({ style: mod.ImpactStyle.Heavy });
        else if (event === 'error') void mod.Haptics.notification({ type: mod.NotificationType.Error });
        else if (event === 'success') void mod.Haptics.notification({ type: mod.NotificationType.Success });
      } catch {
        // ignore native haptic failures
      }
    });
    return;
  }

  // Web Vibration API fallback (Android Chrome / supported mobile browsers)
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      const pattern =
        event === 'move' ? 10 :
        event === 'capture' ? 22 :
        event === 'check' ? [18, 30, 18] :
        event === 'error' ? [35, 35, 35] :
        [15, 25, 30];
      navigator.vibrate(pattern);
    } catch {
      // ignore blocked vibration
    }
  }
}
