import { useCallback, useEffect, useState } from 'react';
import { registerSW } from 'virtual:pwa-register';
import { Lang } from './edgeEngine';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

let swRegistered = false;
export function initPwaServiceWorker() {
  if (swRegistered || typeof window === 'undefined') return;
  swRegistered = true;
  try {
    registerSW({ immediate: true });
  } catch {
    // ignore in environments blocking service worker registration
  }
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    const checkStandalone = () =>
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;

    setIsInstalled(checkStandalone());

    const ua = window.navigator.userAgent.toLowerCase();
    setIsIOS(/iphone|ipad|ipod/.test(ua));

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const onAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onAppInstalled);
    };
  }, []);

  const install = useCallback(async () => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
      setDeferredPrompt(null);
      return true;
    }
    return false;
  }, [deferredPrompt]);

  return {
    isInstallable: !!deferredPrompt,
    isInstalled,
    isIOS,
    install,
  };
}

export type NotifPermissionState = NotificationPermission | 'unsupported';

function getNotifTexts(lang: Lang) {
  if (lang === 'sl') {
    return {
      picksT: 'Novi 1X2 kandidati za danes',
      picksB: 'Edge 1X2 je objavil sveže tekme in kvote 10 stavnic.',
      setT: 'Rezultati so obračunani',
      setB: 'Obračun končanih tekem je posodobljen – preveri dnevnik.',
    };
  }
  return {
    picksT: 'New 1X2 candidates for today',
    picksB: 'Edge 1X2 published today’s fixtures and Top 10 bookmaker odds.',
    setT: 'Results settled',
    setB: 'Finished matches have been settled – check your journal.',
  };
}

async function postSwMessage(msg: Record<string, unknown>) {
  if (!('serviceWorker' in navigator)) return;
  try {
    const reg = await navigator.serviceWorker.ready;
    reg.active?.postMessage(msg);
  } catch {
    // ignore
  }
}

export function useNotifications(lang: Lang, dataUpdated?: string) {
  const getPerm = (): NotifPermissionState => {
    if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
    return Notification.permission;
  };

  const [permission, setPermission] = useState<NotifPermissionState>(getPerm);

  useEffect(() => {
    setPermission(getPerm());
  }, []);

  useEffect(() => {
    if (permission !== 'granted') return;
    postSwMessage({ type: 'edge-texts', lang, texts: getNotifTexts(lang) });
    if (dataUpdated) {
      postSwMessage({ type: 'edge-seen', lastRun: dataUpdated });
    }
  }, [lang, dataUpdated, permission]);

  useEffect(() => {
    if (permission !== 'granted') return;
    postSwMessage({ type: 'edge-check' });
    const onVis = () => {
      if (document.visibilityState === 'visible') {
        postSwMessage({ type: 'edge-check' });
      }
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, [permission]);

  const requestPermission = useCallback(async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported' as const;
    const res = await Notification.requestPermission();
    setPermission(res);
    if (res === 'granted') {
      await postSwMessage({ type: 'edge-texts', lang, texts: getNotifTexts(lang) });
      if (dataUpdated) {
        await postSwMessage({ type: 'edge-seen', lastRun: dataUpdated });
      }
      try {
        const reg = await navigator.serviceWorker.ready;
        const regWithSync = reg as ServiceWorkerRegistration & {
          periodicSync?: { register: (tag: string, opts: { minInterval: number }) => Promise<void> };
        };
        if (regWithSync.periodicSync) {
          await regWithSync.periodicSync.register('edge-check', {
            minInterval: 4 * 3600 * 1000,
          });
        }
      } catch {
        // periodicSync optional
      }
    }
    return res;
  }, [lang, dataUpdated]);

  const sendTestNotification = useCallback(async () => {
    if (typeof window === 'undefined' || !('Notification' in window) || Notification.permission !== 'granted') {
      return;
    }
    const tx = getNotifTexts(lang);
    const options: NotificationOptions = {
      body: tx.picksB,
      icon: 'icons/icon-192.png',
      badge: 'icons/badge-96.png',
      tag: 'edge1x2-test',
    };
    try {
      if ('serviceWorker' in navigator) {
        const reg = await Promise.race([
          navigator.serviceWorker.ready,
          new Promise<null>((resolve) => setTimeout(() => resolve(null), 1200)),
        ]);
        if (reg) {
          await reg.showNotification(tx.picksT, options);
          return;
        }
      }
      new Notification(tx.picksT, options);
    } catch {
      try {
        new Notification(tx.picksT, options);
      } catch {
        // ignore blocked
      }
    }
  }, [lang]);

  return {
    permission,
    requestPermission,
    sendTestNotification,
  };
}

export function useOnlineStatus() {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  return isOnline;
}
