export interface DeviceCapabilities {
  isStandalone: boolean;
  isIOS: boolean;
  isMacOS: boolean;
  isMobileViewport: boolean;
  supportsWakeLock: boolean;
  supportsFullscreen: boolean;
  supportsServiceWorker: boolean;
  supportsMediaSession: boolean;
  supportsStorageEstimate: boolean;
  isOnline: boolean;
}

export function detectDeviceCapabilities(): DeviceCapabilities {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return {
      isStandalone: false,
      isIOS: false,
      isMacOS: false,
      isMobileViewport: false,
      supportsWakeLock: false,
      supportsFullscreen: false,
      supportsServiceWorker: false,
      supportsMediaSession: false,
      supportsStorageEstimate: false,
      isOnline: true,
    };
  }

  const ua = navigator.userAgent || '';
  const isIOS =
    /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isMacOS = /Macintosh|MacIntel|MacPPC|Mac68K/.test(ua) && !isIOS;

  const navWithStandalone = navigator as Navigator & { standalone?: boolean };
  const mediaStandalone =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(display-mode: standalone)').matches;
  const isStandalone = Boolean(mediaStandalone || navWithStandalone.standalone);

  const isMobileViewport =
    typeof window.matchMedia === 'function'
      ? window.matchMedia('(max-width: 767px)').matches
      : false;

  const supportsWakeLock = 'wakeLock' in navigator;
  const supportsFullscreen =
    typeof document !== 'undefined' &&
    Boolean(
      document.fullscreenEnabled ||
        (document as Document & { webkitFullscreenEnabled?: boolean }).webkitFullscreenEnabled,
    );
  const supportsServiceWorker = 'serviceWorker' in navigator;
  const supportsMediaSession = 'mediaSession' in navigator;
  const supportsStorageEstimate = Boolean(
    navigator.storage && typeof navigator.storage.estimate === 'function',
  );

  return {
    isStandalone,
    isIOS,
    isMacOS,
    isMobileViewport,
    supportsWakeLock,
    supportsFullscreen,
    supportsServiceWorker,
    supportsMediaSession,
    supportsStorageEstimate,
    isOnline: navigator.onLine !== false,
  };
}

export interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
  prompt(): Promise<void>;
}
