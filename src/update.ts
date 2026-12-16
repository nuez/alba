/**
 * Keeps the installed app on the latest version (2026-12-03).
 *
 * The service worker serves the copy of the app it saved. A new version is fetched and switched on
 * in the background (skipWaiting + clientsClaim), but the page that is open keeps running the old
 * code. So: look for a new version on start, whenever the app comes back on screen and every half
 * hour; when one has taken over, reload at a safe moment (the home screen), never in the middle of
 * an exercise. After that reload the app opens straight on the home screen.
 */

const CHECK_EVERY_MS = 30 * 60 * 1000;
const RESUME_KEY = 'alba-update-resume';

export interface Updater {
  /** A new version has taken over and this page still runs the old one. */
  readonly pending: boolean;
  /** Reload now if a new version is waiting for it (call it where a reload loses nothing). */
  reloadIfPending(): boolean;
}

/** True once, right after the reload for an update: skip the splash and go home. */
export function resumingAfterUpdate(): boolean {
  try {
    const was = sessionStorage.getItem(RESUME_KEY) === '1';
    sessionStorage.removeItem(RESUME_KEY);
    return was;
  } catch {
    return false;
  }
}

/** `isSafe` says whether a reload now would lose nothing (she is on the home screen). */
export function keepUpToDate(isSafe: () => boolean): Updater {
  let pending = false;
  const reload = () => {
    try { sessionStorage.setItem(RESUME_KEY, '1'); } catch { /* private mode: the splash shows */ }
    location.reload();
  };
  const updater: Updater = {
    get pending() { return pending; },
    reloadIfPending() {
      if (!pending) return false;
      reload();
      return true;
    },
  };
  if (!('serviceWorker' in navigator) || import.meta.env.DEV) return updater;

  const sw = navigator.serviceWorker;
  // The very first install also takes over this page, but this page is already the new version.
  const hadController = !!sw.controller;
  sw.addEventListener('controllerchange', () => {
    if (!hadController || pending) return;
    pending = true;
    if (isSafe()) reload();
  });

  sw.register('/sw.js', { scope: '/', updateViaCache: 'none' }).then((reg) => {
    const check = () => { if (navigator.onLine !== false) reg.update().catch(() => { /* offline */ }); };
    setInterval(check, CHECK_EVERY_MS);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') check();
    });
  }).catch(() => { /* no service worker: the browser loads the page from the network */ });
  return updater;
}
