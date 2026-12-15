import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { t } from '../i18n';
import { Icon } from './Icon';

// "Download the App" — platform-aware PWA install button.
//
// - Android / desktop Chrome: uses the native `beforeinstallprompt`
//   (captured module-wide below) to show the system install dialog.
// - iPhone / iPad: iOS Safari has no install prompt API, so we show a
//   short 3-step guide (Share → Add to Home Screen → Add). Non-Safari
//   iOS browsers (Chrome/Firefox) cannot add to home screen, so we tell
//   the user to open the page in Safari.
// - If the app is already running installed (standalone display-mode or
//   iOS navigator.standalone), the button is hidden entirely.
// - If no install prompt is available yet/fallback (desktop Edge/older
//   browsers), we fall back to the browser menu instructions.
//
// Sheets/toasts are rendered through a portal to <body>: the button lives
// inside the Dashboard's fixed, scrolling container, and a plain fixed
// overlay there gets clipped by that container's stacking/overflow context.
let deferredPrompt = null;
let listenersAttached = false;

function ensurePromptListeners() {
  if (listenersAttached || typeof window === 'undefined') return;
  listenersAttached = true;
  window.addEventListener('beforeinstallprompt', (e) => {
    // Prevent Chrome's mini-infobar; we trigger the prompt from our button.
    e.preventDefault();
    deferredPrompt = e;
    notifyPrompt();
  });
  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    notifyPrompt();
  });
}

// Tiny module-level pub/sub so every mounted button stays in sync.
const subscribers = new Set();
function notifyPrompt() {
  subscribers.forEach((fn) => {
    try { fn(); } catch { /* ignore */ }
  });
}

function isStandalone() {
  if (typeof window === 'undefined') return false;
  const mq = window.matchMedia?.('(display-mode: standalone)').matches;
  const iosStandalone = window.navigator?.standalone === true;
  return Boolean(mq || iosStandalone);
}

function detectPlatform() {
  if (typeof navigator === 'undefined') return 'other';
  const ua = navigator.userAgent || '';
  // iPadOS 13+ reports as Macintosh — touch points disambiguate.
  const isIOS = /iPhone|iPad|iPod/i.test(ua) || (ua.includes('Macintosh') && navigator.maxTouchPoints > 1);
  if (isIOS) return 'ios';
  if (/Android/i.test(ua)) return 'android';
  return 'other';
}

function isIOSSafari() {
  const ua = navigator.userAgent || '';
  return /Safari/i.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS/i.test(ua);
}

function SheetShell({ lang, onClose, children }) {
  return (
    <div className="fixed inset-0 z-[90] flex items-end justify-center" role="dialog" aria-modal="true" aria-label={t(lang, 'installApp')}>
      <button type="button" aria-label={t(lang, 'close')} className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-md mx-3 mb-24 rounded-[24px] bg-white p-5 shadow-2xl animate-in slide-in-from-bottom-4 duration-300">
        {children}
      </div>
    </div>
  );
}

function SheetHeader({ lang, onClose }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="flex items-center gap-3 min-w-0">
        <img src="/icons/icon-192.png" alt="" className="w-12 h-12 rounded-2xl shadow-sm shrink-0" />
        <div className="min-w-0">
          <p className="text-headline-md font-bold text-on-surface leading-tight">{t(lang, 'installApp')}</p>
          <p className="text-body-sm text-on-surface-variant">OPTM Patient App</p>
        </div>
      </div>
      <button type="button" onClick={onClose} aria-label={t(lang, 'close')} className="w-9 h-9 rounded-full bg-surface-container-low flex items-center justify-center text-on-surface-variant shrink-0">
        <Icon name="close" size={18} />
      </button>
    </div>
  );
}

export function InstallAppButton({ lang = 'en', className = '' }) {
  const [, forceUpdate] = useState(0);
  const [showIOSSheet, setShowIOSSheet] = useState(false);
  const [showFallbackSheet, setShowFallbackSheet] = useState(false);
  const [installedMsg, setInstalledMsg] = useState(false);

  useEffect(() => {
    ensurePromptListeners();
    const update = () => forceUpdate((n) => n + 1);
    subscribers.add(update);
    // Re-check standalone shortly after mount (iOS sets it pre-hydration too).
    update();
    return () => subscribers.delete(update);
  }, []);

  useEffect(() => {
    const onInstalled = () => setInstalledMsg(true);
    window.addEventListener('appinstalled', onInstalled);
    return () => window.removeEventListener('appinstalled', onInstalled);
  }, []);

  if (isStandalone()) return null;

  const platform = detectPlatform();
  const ios = platform === 'ios';

  const handleClick = async () => {
    // Android / desktop with a native prompt: one tap → system dialog.
    if (deferredPrompt) {
      try {
        deferredPrompt.prompt();
        const choice = await deferredPrompt.userChoice;
        if (choice?.outcome === 'accepted') setInstalledMsg(true);
      } catch {
        // prompt() can throw if called late; fall through to guidance.
      } finally {
        deferredPrompt = null;
        notifyPrompt();
      }
      return;
    }
    // iOS: guided steps (Safari only can actually install).
    if (ios) {
      setShowIOSSheet(true);
      return;
    }
    // Fallback (older desktop browsers): explain the browser-menu path.
    setShowFallbackSheet(true);
  };

  const iosSheet = ios && showIOSSheet && (
    <SheetShell lang={lang} onClose={() => setShowIOSSheet(false)}>
      <SheetHeader lang={lang} onClose={() => setShowIOSSheet(false)} />
      {isIOSSafari() ? (
        <ol className="mt-4 space-y-3 text-body-md text-on-surface">
          <li className="flex items-center gap-3"><span className="w-7 h-7 rounded-full bg-primary-fixed flex items-center justify-center shrink-0"><Icon name="ios_share" size={17} fill={1} /></span><span>{t(lang, 'iosInstall1')}</span></li>
          <li className="flex items-center gap-3"><span className="w-7 h-7 rounded-full bg-primary-fixed flex items-center justify-center shrink-0"><Icon name="add_box" size={17} fill={1} /></span><span>{t(lang, 'iosInstall2')}</span></li>
          <li className="flex items-center gap-3"><span className="w-7 h-7 rounded-full bg-primary-fixed flex items-center justify-center shrink-0"><Icon name="check" size={17} fill={1} /></span><span>{t(lang, 'iosInstall3')}</span></li>
        </ol>
      ) : (
        <p className="mt-4 text-body-md text-on-surface-variant">{t(lang, 'iosSafariOnly')}</p>
      )}
      <button type="button" onClick={() => setShowIOSSheet(false)} className="mt-5 w-full py-3 rounded-2xl bg-primary text-on-primary font-bold text-label-lg active:scale-[0.98] transition-transform">
        {t(lang, 'gotIt')}
      </button>
    </SheetShell>
  );

  const fallbackSheet = showFallbackSheet && (
    <SheetShell lang={lang} onClose={() => setShowFallbackSheet(false)}>
      <SheetHeader lang={lang} onClose={() => setShowFallbackSheet(false)} />
      <p className="mt-4 text-body-md text-on-surface-variant">{t(lang, platform === 'android' ? 'androidMenuHint' : 'desktopMenuHint')}</p>
      <button type="button" onClick={() => setShowFallbackSheet(false)} className="mt-5 w-full py-3 rounded-2xl bg-primary text-on-primary font-bold text-label-lg active:scale-[0.98] transition-transform">
        {t(lang, 'gotIt')}
      </button>
    </SheetShell>
  );

  const installedToast = installedMsg && (
    <div className="fixed left-1/2 -translate-x-1/2 bottom-24 z-[95] max-w-sm w-[calc(100%-2rem)] animate-in slide-in-from-bottom-2 duration-200" role="status">
      <div className="px-4 py-3 rounded-2xl border flex items-center gap-3 backdrop-blur-md font-bold text-xs bg-emerald-900/95 text-emerald-300 border-emerald-500/40 shadow-2xl">
        <Icon name="check_circle" size={18} fill={1} className="text-emerald-400 shrink-0" />
        <span className="flex-1 text-slate-100">{t(lang, 'appInstalledMsg')}</span>
        <button type="button" onClick={() => setInstalledMsg(false)} aria-label={t(lang, 'close')} className="shrink-0">
          <Icon name="close" size={16} />
        </button>
      </div>
    </div>
  );

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        aria-label={t(lang, 'downloadApp')}
        className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-full bg-gradient-to-r from-primary to-secondary text-on-primary font-bold text-[13px] shadow-md shadow-primary/30 hover:shadow-primary/50 active:scale-95 transition-all whitespace-nowrap ${className}`}
      >
        <Icon name="download" size={17} fill={1} className="shrink-0" />
        <span>{t(lang, 'downloadApp')}</span>
      </button>

      {typeof document !== 'undefined' && createPortal(
        <>
          {iosSheet}
          {fallbackSheet}
          {installedToast}
        </>,
        document.body
      )}
    </>
  );
}
