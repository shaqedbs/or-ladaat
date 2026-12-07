import { Capacitor } from '@capacitor/core';
import { getNativeSpeechPlugin } from './nativeSpeechBridge';
import { stopSpeaking } from './sound';

export type BackHandler = () => boolean;

const backHandlers: BackHandler[] = [];
let exitingApp = false;

declare global {
  interface Window {
    __orLaDaatHandleBack?: () => boolean;
    orLaDaatDesktop?: {
      platform?: string;
      isElectron?: boolean;
      exitApp?: () => Promise<void>;
    };
  }
}

/**
 * Registers a LIFO Back-navigation handler.
 * Topmost (most recently mounted modal/overlay) runs first; return `true` when handled.
 */
export function registerBackHandler(handler: BackHandler): () => void {
  backHandlers.push(handler);
  return () => {
    const idx = backHandlers.lastIndexOf(handler);
    if (idx !== -1) {
      backHandlers.splice(idx, 1);
    }
  };
}

/**
 * Invoked by Android `MainActivity.OnBackPressedCallback` OR browser/PWA `popstate`.
 * Walks registered handlers top-to-bottom until one handles the Back navigation.
 */
export function dispatchAppBack(): boolean {
  for (let i = backHandlers.length - 1; i >= 0; i -= 1) {
    try {
      if (backHandlers[i]()) {
        return true;
      }
    } catch {
      // keep walking fallback handlers
    }
  }
  return false;
}

/**
 * Installs the global bridge (`window.__orLaDaatHandleBack`) for Android APK
 * AND a history-guard `popstate` listener for Web / PWA browsers on mobile!
 */
export function installGlobalBackNavigation(): () => void {
  if (typeof window === 'undefined') return () => {};

  window.__orLaDaatHandleBack = () => dispatchAppBack();

  const isNative = (() => {
    try {
      return Capacitor.isNativePlatform();
    } catch {
      return false;
    }
  })();

  // Native Android handles Back directly via MainActivity.OnBackPressedDispatcher
  // without polluting WebView history.
  if (isNative) {
    return () => {
      if (window.__orLaDaatHandleBack) {
        delete window.__orLaDaatHandleBack;
      }
    };
  }

  // Web / PWA / mobile browser: push a single sentinel state so the phone's Back button
  // navigates inside the app and triggers the Exit Confirmation dialog before leaving.
  const ensureGuardState = () => {
    try {
      const state = window.history.state as { orLaDaatGuard?: boolean } | null;
      if (!state?.orLaDaatGuard) {
        window.history.pushState({ orLaDaatGuard: true }, '', window.location.href);
      }
    } catch {
      // ignore restricted history environments (e.g. file:// in Electron)
    }
  };

  ensureGuardState();

  const onPopState = () => {
    if (exitingApp) return;
    ensureGuardState();
    dispatchAppBack();
  };

  window.addEventListener('popstate', onPopState);
  return () => {
    window.removeEventListener('popstate', onPopState);
    if (window.__orLaDaatHandleBack) {
      delete window.__orLaDaatHandleBack;
    }
  };
}

/**
 * Executes confirmed exit from the app on Android APK, Windows Electron, or Web/PWA.
 */
export async function requestAppExit(): Promise<void> {
  stopSpeaking();
  exitingApp = true;

  // 1. Native Android APK (Capacitor)
  const nativePlugin = getNativeSpeechPlugin();
  if (nativePlugin?.exitApp) {
    try {
      await nativePlugin.exitApp();
      return;
    } catch {
      // fall through
    }
  }

  // 2. Windows / Desktop Electron (.exe)
  if (typeof window !== 'undefined' && window.orLaDaatDesktop?.exitApp) {
    try {
      await window.orLaDaatDesktop.exitApp();
      return;
    } catch {
      // fall through
    }
  }

  // 3. Web / PWA browser fallback
  if (typeof window !== 'undefined') {
    try {
      window.close();
    } catch {
      // ignore
    }
    try {
      const hState = window.history.state as { orLaDaatGuard?: boolean } | null;
      if (hState?.orLaDaatGuard && window.history.length > 2) {
        window.history.go(-2);
      } else if (window.history.length > 1) {
        window.history.back();
      }
    } catch {
      // ignore
    }
    // Reset guard flag in case browser refused to close the standalone tab
    window.setTimeout(() => {
      exitingApp = false;
    }, 800);
  }
}
