/**
 * The member app's own version, and the way to fetch it afresh by hand.
 *
 * Updates normally arrive on their own (`serviceWorkerRegistration.ts`). This
 * is the manual way out for a phone that still shows an old app: it lets go of
 * the stored shell and loads the app from the site again.
 */

/**
 * The time of the commit this bundle was built from (ISO), so a member can say
 * which app they have and it can be matched to a commit.
 */
export const APP_VERSION_TIME: string = __APP_VERSION_TIME__;

/** Workbox stores the precached shell under this prefix, followed by the worker's scope. */
const SHELL_CACHE_PREFIX = 'workbox-precache';

export type AppRefreshOutcome = 'reloading' | 'offline' | 'unreachable';

/**
 * Load the app afresh: drop the stored shell, unregister its worker and
 * reload, so the page and a new worker both come from the site.
 *
 * Only the shell goes. The member's name and settings (local storage) and the
 * downloaded mushaf (its own cache) stay. The site is asked first, because
 * without a connection the stored shell is all the app has.
 *
 * The origin may host other apps (a GitHub Pages user site does), so only this
 * app's registration and this app's shell cache are touched.
 */
export async function refreshApp(): Promise<AppRefreshOutcome> {
  if (!navigator.onLine) return 'offline';
  const base = import.meta.env.BASE_URL;
  try {
    const answer = await fetch(`${base}sw.js`, { cache: 'no-store' });
    if (!answer.ok) return 'unreachable';
  } catch {
    return 'unreachable';
  }

  // Whatever fails below, the reload still asks the site for the page.
  try {
    const registration = await navigator.serviceWorker?.getRegistration(base);
    if (registration) {
      const { scope } = registration;
      await registration.unregister();
      if (typeof caches !== 'undefined') {
        const names = await caches.keys();
        await Promise.all(
          names
            .filter((name) => name.startsWith(SHELL_CACHE_PREFIX) && name.endsWith(scope))
            .map((name) => caches.delete(name)),
        );
      }
    }
  } catch {
    // Storage the browser will not let us clear is not worth stopping for.
  }
  window.location.reload();
  return 'reloading';
}
