import React, { useEffect, useState } from 'react';
import { RefreshCw, WifiOff } from 'lucide-react';
import { Button } from './ui/Button';

export const PwaStatusController: React.FC = () => {
  const [isOffline, setIsOffline] = useState<boolean>(
    typeof navigator !== 'undefined' ? !navigator.onLine : false,
  );
  const [waitingWorker, setWaitingWorker] = useState<ServiceWorker | null>(null);

  useEffect(() => {
    const goOnline = () => setIsOffline(false);
    const goOffline = () => setIsOffline(true);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  // Safe, subpath-aware Service Worker registration in production builds
  useEffect(() => {
    if (!import.meta.env.PROD || typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
      return;
    }

    let cancelled = false;
    const swUrl = `${import.meta.env.BASE_URL}sw.js`;

    navigator.serviceWorker
      .register(swUrl, { scope: import.meta.env.BASE_URL })
      .then((registration) => {
        if (cancelled) return;
        if (registration.waiting) {
          setWaitingWorker(registration.waiting);
        }

        registration.addEventListener('updatefound', () => {
          const installing = registration.installing;
          if (!installing) return;
          installing.addEventListener('statechange', () => {
            if (installing.state === 'installed' && navigator.serviceWorker.controller) {
              setWaitingWorker(installing);
            }
          });
        });
      })
      .catch(() => {
        // Ignore SW registration failure in restricted environments
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const handleActivateUpdate = () => {
    if (!waitingWorker) return;
    waitingWorker.postMessage({ type: 'SKIP_WAITING' });
    navigator.serviceWorker.addEventListener(
      'controllerchange',
      () => {
        window.location.reload();
      },
      { once: true },
    );
    setWaitingWorker(null);
  };

  if (!isOffline && !waitingWorker) {
    return null;
  }

  return (
    <div className="fixed top-3 left-1/2 -translate-x-1/2 z-[65] flex flex-col items-center gap-2 px-4 w-full max-w-lg pointer-events-none">
      {isOffline && (
        <div
          role="status"
          className="pointer-events-auto liquid-glass-elevated rounded-full px-4 py-2 flex items-center gap-2.5 text-xs font-medium text-amber-700 dark:text-amber-300 shadow-lg"
        >
          <WifiOff className="w-4 h-4 shrink-0 text-amber-500" />
          <span>
            Offline Mode — Your SiteDeck library works locally; external websites need internet.
          </span>
        </div>
      )}

      {waitingWorker && (
        <div
          role="alert"
          className="pointer-events-auto liquid-glass-elevated rounded-full pl-4 pr-2 py-1.5 flex items-center gap-3 text-xs font-medium text-slate-800 dark:text-slate-100 shadow-lg"
        >
          <span>A newer version of SiteDeck is ready.</span>
          <Button variant="primary" size="sm" onClick={handleActivateUpdate}>
            <RefreshCw className="w-3.5 h-3.5" />
            Update
          </Button>
        </div>
      )}
    </div>
  );
};
