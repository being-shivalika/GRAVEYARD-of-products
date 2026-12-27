import { useEffect, useState } from 'react';
import { IconX, IconDownload } from './Icons';

const DISMISS_KEY = 'graveyard_pwa_install_dismissed_v1';
const DISMISS_COOLDOWN_MS = 14 * 24 * 60 * 60 * 1000; // 14 days

function isStandaloneMode() {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia?.('(display-mode: standalone)').matches ||
    window.navigator.standalone === true
  );
}

function isIosSafari() {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const isIos = /iphone|ipad|ipod/i.test(ua);
  const isSafari = /safari/i.test(ua) && !/crios|fxios|edgios|opios/i.test(ua);
  return isIos && isSafari;
}

function isRecentlyDismissed() {
  try {
    const raw = localStorage.getItem(DISMISS_KEY);
    if (!raw) return false;
    const ts = Number(raw);
    return Number.isFinite(ts) && Date.now() - ts < DISMISS_COOLDOWN_MS;
  } catch {
    return false;
  }
}

export default function InstallPrompt() {
  const [deferredEvent, setDeferredEvent] = useState(null);
  const [showIosHint, setShowIosHint] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (isStandaloneMode() || isRecentlyDismissed()) return;

    const onBeforeInstall = (e) => {
      e.preventDefault();
      setDeferredEvent(e);
      setVisible(true);
    };

    const onAppInstalled = () => {
      setVisible(false);
      setDeferredEvent(null);
      try { localStorage.setItem(DISMISS_KEY, String(Date.now())); } catch {}
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onAppInstalled);

    if (isIosSafari()) {
      setShowIosHint(true);
      setVisible(true);
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onAppInstalled);
    };
  }, []);

  const handleDismiss = () => {
    setVisible(false);
    try { localStorage.setItem(DISMISS_KEY, String(Date.now())); } catch {}
  };

  const handleInstall = async () => {
    if (!deferredEvent) return;
    deferredEvent.prompt();
    const choice = await deferredEvent.userChoice.catch(() => ({ outcome: 'dismissed' }));
    setDeferredEvent(null);
    setVisible(false);
    if (choice?.outcome !== 'accepted') {
      try { localStorage.setItem(DISMISS_KEY, String(Date.now())); } catch {}
    }
  };

  if (!visible || isStandaloneMode()) return null;

  return (
    <div className="px-3.5 py-2.5 bg-[#eee7f7]/75 border-b border-[#dcd1eb]/70 flex items-center justify-between gap-2.5 text-xs lg:hidden">
      <div className="flex items-center gap-2.5 min-w-0">
        <img
          src="/icons/logo.png"
          alt=""
          className="w-8 h-8 rounded-[9px] shrink-0"
        />
        <div className="min-w-0">
          <div className="font-semibold text-[13px] text-[#252525] truncate">Install Graveyard</div>
          <div className="text-[11.5px] text-[#4a3f5c] truncate">
            {showIosHint && !deferredEvent
              ? 'Tap Share, then Add to Home Screen'
              : 'Launch fullscreen from your home screen'}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-1 shrink-0">
        {deferredEvent && (
          <button
            type="button"
            onClick={handleInstall}
            className="nb-btn-primary h-8 px-3 text-[12px]"
          >
            <IconDownload className="w-3 h-3" /> Install
          </button>
        )}
        <button
          type="button"
          onClick={handleDismiss}
          className="w-8 h-8 flex items-center justify-center rounded-full text-[#4a3f5c] hover:bg-white/60 hover:text-[#252525] cursor-pointer"
          aria-label="Dismiss install prompt"
        >
          <IconX className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
