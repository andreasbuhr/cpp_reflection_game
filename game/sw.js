// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 Andreas Buhr. Part of The Reflection Workshop; see LICENSE.txt.
// The service worker: it keeps a copy of every file the game loads, so that
// after the first visit no connection is needed.
//
// There is no list of files to maintain. Whatever the game asks for is kept.
//
// With a connection the server is asked first, so a new version of the game
// shows at once. The question is cheap: an unchanged file is not sent again.
// Without a connection, or when the server takes longer than a moment, the
// kept copy answers.
//
// The compiler (32 MB) and its headers (9 MB) are too large to ask about on
// every visit. They are always answered from the copy, and are replaced only
// when toolchain.json, which names the compiler's version, has changed.

const CACHE = 'workshop-1';
const LARGE = /\/spike\/out\/(cc1plus\.wasm|sysroot\.pack)$/;
const VERSION_FILE = /\/spike\/out\/toolchain\.json$/;
const PATIENCE = 2500;          // how long the server may take before the copy answers
let slowUntil = 0;              // after a slow answer, do not wait for the server for a while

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
  if (Date.now() < slowUntil) return kept;
  let timer;
  const late = new Promise((done) => { timer = setTimeout(() => { slowUntil = Date.now() + 30e3; done(kept); }, PATIENCE); });
  return Promise.race([fresh.catch(() => kept).finally(() => clearTimeout(timer)), late]);
}

const stamp = (r) => r.headers.get('ETag') ?? r.headers.get('Last-Modified');

// Asks the server. Gives back the kept copy if the file has not changed.
async function renew(cache, url, kept) {
  const res = await fetch(url, { cache: 'no-cache' });
  if (!res.ok) return kept ?? res;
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
