import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { APP_VERSION_TIME, refreshApp } from '@/app/member/install/appUpdate';

const SCOPE = 'https://example.test/CollectiveKhatma/';

function environment({ online = true, registered = true } = {}) {
  const unregister = vi.fn().mockResolvedValue(true);
  const getRegistration = vi
    .fn()
    .mockResolvedValue(registered ? { scope: SCOPE, unregister } : undefined);
  const reload = vi.fn();
  const stored = new Set([
    `workbox-precache-v2-${SCOPE}`,
    'workbox-precache-v2-https://example.test/another-app/',
    'quran-mushaf-v1',
  ]);
  const cacheStorage = {
    keys: vi.fn(() => Promise.resolve([...stored])),
    delete: vi.fn((name: string) => Promise.resolve(stored.delete(name))),
  };
  const fetchFile = vi.fn().mockResolvedValue({ ok: true });
  vi.stubGlobal('navigator', { onLine: online, serviceWorker: { getRegistration } });
  vi.stubGlobal('window', { location: { reload } });
  vi.stubGlobal('caches', cacheStorage);
  vi.stubGlobal('fetch', fetchFile);
  return { unregister, getRegistration, reload, stored, fetchFile };
}

beforeEach(() => {
  vi.stubEnv('BASE_URL', '/CollectiveKhatma/');
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe('fetching the latest app by hand', () => {
  it('drops this app’s stored shell and its worker, then reloads', async () => {
    const env = environment();
    await expect(refreshApp()).resolves.toBe('reloading');
    expect(env.fetchFile).toHaveBeenCalledWith('/CollectiveKhatma/sw.js', {
      cache: 'no-store',
    });
    expect(env.getRegistration).toHaveBeenCalledWith('/CollectiveKhatma/');
    expect(env.unregister).toHaveBeenCalledTimes(1);
    expect(env.reload).toHaveBeenCalledTimes(1);
    expect(env.stored.has(`workbox-precache-v2-${SCOPE}`)).toBe(false);
  });

  it('keeps the downloaded mushaf and other apps on the same site', async () => {
    const env = environment();
    await refreshApp();
    expect([...env.stored].sort()).toEqual([
      'quran-mushaf-v1',
      'workbox-precache-v2-https://example.test/another-app/',
    ]);
  });

  it('touches nothing without a connection: the stored shell is all the app has', async () => {
    const env = environment({ online: false });
    await expect(refreshApp()).resolves.toBe('offline');
    expect(env.fetchFile).not.toHaveBeenCalled();
    expect(env.unregister).not.toHaveBeenCalled();
    expect(env.reload).not.toHaveBeenCalled();
    expect(env.stored.size).toBe(3);
  });

  it('touches nothing when the site does not answer', async () => {
    const env = environment();
    env.fetchFile.mockRejectedValueOnce(new Error('no route'));
    await expect(refreshApp()).resolves.toBe('unreachable');
    env.fetchFile.mockResolvedValueOnce({ ok: false });
    await expect(refreshApp()).resolves.toBe('unreachable');
    expect(env.unregister).not.toHaveBeenCalled();
    expect(env.reload).not.toHaveBeenCalled();
    expect(env.stored.size).toBe(3);
  });

  it('still reloads from the site when there is no worker or storage cannot be cleared', async () => {
    const bare = environment({ registered: false });
    await expect(refreshApp()).resolves.toBe('reloading');
    expect(bare.reload).toHaveBeenCalledTimes(1);
    expect(bare.stored.size).toBe(3);

    const failing = environment();
    failing.unregister.mockRejectedValueOnce(new Error('denied'));
    await expect(refreshApp()).resolves.toBe('reloading');
    expect(failing.reload).toHaveBeenCalledTimes(1);
  });

  it('carries the time of the version it was built from', () => {
    expect(Number.isNaN(new Date(APP_VERSION_TIME).getTime())).toBe(false);
  });
});

describe('files an older installed app still asks the site for', () => {
  // The app shell from before the design refresh draws its bottom bar from
  // these files and fetches them from the site, not from its stored shell.
  // Removing them left phones that had not updated yet with an empty bar.
  it.each(['home', 'khatmas', 'personal', 'quran', 'settings'])(
    'keeps public/icons/%s.svg',
    (name) => {
      expect(existsSync(resolve(__dirname, `../../public/icons/${name}.svg`))).toBe(true);
    },
  );
});
