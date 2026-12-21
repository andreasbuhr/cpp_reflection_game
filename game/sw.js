// The service worker: it keeps a copy of every file the game loads, so that
// after the first visit no connection is needed.
//
// There is no list of files to maintain. Whatever the game asks for is kept.
// A file that is already kept is answered at once from the copy; in the
// background the server is asked whether it has changed, and a changed file
// replaces the copy. An update of the game therefore shows on the visit after
// the one that fetched it.
//
// The compiler (32 MB) and its headers (9 MB) are too large to compare on
// every visit. They are replaced only when toolchain.json, which names the
// compiler's version, has changed.

const CACHE = 'workshop-1';
const LARGE = /\/spike\/out\/(cc1plus\.wasm|sysroot\.pack)$/;
const VERSION_FILE = /\/spike\/out\/toolchain\.json$/;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  url.hash = '';
  e.respondWith(answer(e, url.href));
});

async function answer(e, url) {
  const cache = await caches.open(CACHE);
  const kept = await cache.match(url);
  if (kept && LARGE.test(url)) return kept;
  const fresh = renew(cache, url, kept);
  if (!kept) return fresh;
  e.waitUntil(fresh.catch(() => {}));
  return kept;
}

const stamp = (r) => r.headers.get('ETag') ?? r.headers.get('Last-Modified');

async function renew(cache, url, kept) {
  const res = await fetch(url, { cache: 'no-cache' });
  if (!res.ok) return res;
  const same = kept && stamp(kept) !== null && stamp(kept) === stamp(res);
  if (same) { res.body?.cancel(); return kept; }
  await cache.put(url, res.clone());
  if (kept && VERSION_FILE.test(url)) await renewLarge(cache, url);
  return res;
}

// A new compiler: fetch its large files afresh and replace the copies.
async function renewLarge(cache, versionUrl) {
  for (const name of ['cc1plus.wasm', 'sysroot.pack']) {
    const url = new URL(name, versionUrl).href;
    try {
      const res = await fetch(url, { cache: 'reload' });
      if (res.ok) await cache.put(url, res);
    } catch { /* offline: the old copy stays until the next visit */ }
  }
}
