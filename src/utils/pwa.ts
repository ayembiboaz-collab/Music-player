export interface RuntimeCapabilities {
  isStandalone: boolean;
  isIOS: boolean;
  isIPadOS: boolean;
  isMacOS: boolean;
  isSafari: boolean;
  supportsIndexedDB: boolean;
  supportsServiceWorker: boolean;
  supportsWakeLock: boolean;
  supportsWebShare: boolean;
  supportsMediaSession: boolean;
  supportsStorageEstimate: boolean;
}

export function detectRuntimeCapabilities(): RuntimeCapabilities {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return {
      isStandalone: false,
      isIOS: false,
      isIPadOS: false,
      isMacOS: false,
      isSafari: false,
      supportsIndexedDB: false,
      supportsServiceWorker: false,
      supportsWakeLock: false,
      supportsWebShare: false,
      supportsMediaSession: false,
      supportsStorageEstimate: false,
    };
  }

  const ua = navigator.userAgent || '';
  const platform = navigator.platform || '';
  const isIOS = /iPhone|iPod/i.test(ua);
  const isIPadOS =
    /iPad/i.test(ua) || (platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isMacOS = /Macintosh|Mac OS X/i.test(ua) && !isIPadOS;
  const isSafari =
    /Safari/i.test(ua) && !/Chrome|CriOS|FxiOS|EdgiOS|Android/i.test(ua);

  const appleStandalone =
    'standalone' in navigator &&
    Boolean((navigator as Navigator & { standalone?: boolean }).standalone);
  const mediaStandalone =
    typeof window.matchMedia === 'function' &&
    (window.matchMedia('(display-mode: standalone)').matches ||
      window.matchMedia('(display-mode: minimal-ui)').matches);

  return {
    isStandalone: appleStandalone || mediaStandalone,
    isIOS,
    isIPadOS,
    isMacOS,
    isSafari,
    supportsIndexedDB: 'indexedDB' in window,
    supportsServiceWorker: 'serviceWorker' in navigator,
    supportsWakeLock: 'wakeLock' in navigator,
    supportsWebShare: 'share' in navigator,
    supportsMediaSession: 'mediaSession' in navigator,
    supportsStorageEstimate: Boolean(navigator.storage && navigator.storage.estimate),
  };
}

interface WakeLockSentinelLike {
  released: boolean;
  release: () => Promise<void>;
}

let activeWakeLock: WakeLockSentinelLike | null = null;

export async function acquireScreenWakeLock(): Promise<boolean> {
  if (typeof navigator === 'undefined' || !('wakeLock' in navigator)) {
    return false;
  }
  try {
    if (activeWakeLock && !activeWakeLock.released) {
      return true;
    }
    const navWithWakeLock = navigator as Navigator & {
      wakeLock: { request: (type: 'screen') => Promise<WakeLockSentinelLike> };
    };
    activeWakeLock = await navWithWakeLock.wakeLock.request('screen');
    return true;
  } catch {
    return false;
  }
}

export async function releaseScreenWakeLock(): Promise<void> {
  if (activeWakeLock && !activeWakeLock.released) {
    try {
      await activeWakeLock.release();
    } catch {
      // Ignore release race conditions when document visibility changes
    }
  }
  activeWakeLock = null;
}

export async function estimateStorageUsage(): Promise<{
  usageBytes: number;
  quotaBytes: number;
} | null> {
  if (typeof navigator === 'undefined' || !navigator.storage?.estimate) {
    return null;
  }
  try {
    const est = await navigator.storage.estimate();
    return {
      usageBytes: est.usage ?? 0,
      quotaBytes: est.quota ?? 0,
    };
  } catch {
    return null;
  }
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  let idx = 0;
  let val = bytes;
  while (val >= 1024 && idx < units.length - 1) {
    val /= 1024;
    idx++;
  }
  return `${val.toFixed(idx === 0 ? 0 : 1)} ${units[idx]}`;
}

/**
 * Plays a gentle two-tone glass chime via Web Audio API when the Workspace Sleep Timer completes.
 */
export function playSleepTimerChime(): void {
  if (typeof window === 'undefined') return;
  const AudioCtx =
    window.AudioContext ||
    (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return;

  try {
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const notes = [523.25, 659.25]; // C5 -> E5 soft chime
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.22);
      gain.gain.setValueAtTime(0.001, now + idx * 0.22);
      gain.gain.exponentialRampToValueAtTime(0.08, now + idx * 0.22 + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.22 + 0.55);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.22);
      osc.stop(now + idx * 0.22 + 0.6);
    });
  } catch {
    // Ignore audio context autoplay blocks in headless environments
  }
}

/**
 * Opens an external URL safely respecting referrer-stripping and popup geometry preferences.
 */
export function launchExternalWebsite(
  url: string,
  mode: 'popup' | 'new-tab' | 'same-tab',
  options: {
    stripReferrer: boolean;
    popupWidth: number;
    popupHeight: number;
    targetId?: string;
  },
): boolean {
  if (typeof window === 'undefined') return false;

  if (mode === 'same-tab') {
    if (options.stripReferrer) {
      const a = document.createElement('a');
      a.href = url;
      a.rel = 'noreferrer';
      a.target = '_self';
      document.body.appendChild(a);
      a.click();
      a.remove();
    } else {
      window.location.assign(url);
    }
    return true;
  }

  if (mode === 'popup') {
    const width = Math.max(360, options.popupWidth || 1180);
    const height = Math.max(480, options.popupHeight || 780);
    const left = Math.max(0, Math.round((window.screen.availWidth - width) / 2));
    const top = Math.max(0, Math.round((window.screen.availHeight - height) / 2));
    const features = [
      `width=${width}`,
      `height=${height}`,
      `left=${left}`,
      `top=${top}`,
      'menubar=no',
      'toolbar=no',
      'location=yes',
      'status=no',
      'resizable=yes',
      'scrollbars=yes',
      options.stripReferrer ? 'noopener,noreferrer' : 'noopener',
    ].join(',');
    const win = window.open(url, options.stripReferrer ? '_blank' : `sitedeck_${options.targetId || 'app'}`, features);
    return Boolean(win || options.stripReferrer);
  }

  // new-tab
  const features = options.stripReferrer ? 'noopener,noreferrer' : 'noopener';
  window.open(url, '_blank', features);
  return true;
}
