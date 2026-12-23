/* global clients */
// The offline service worker. scripts/prerender.mjs copies this file to dist/sw.js and fills in BUILD: the build's id, the files
// every page needs (core), and every file of the site (all). Not used by `vite dev` or the one-file build.
//   pages (navigations)  network first, the cached copy when offline (any page you opened works offline)
//   /assets/*            cache first: the names carry a content hash, so a cached copy is never stale
//   other files          the cached copy at once, refreshed in the background
// "Save for offline" on the profile page asks for every file; after a new deploy the new worker downloads only what changed
// (unchanged /assets/ names are copied from the old cache).
const BUILD = self.__KD_BUILD__ || { id: 'dev', core: [], all: [], bytes: 0 };
const CACHE = 'kd-v-' + BUILD.id, META = 'kd-meta', FULL = '/__kd-offline-full';
const PAGE_404 = '/404.html';

const skip = url => url.origin !== self.location.origin || /^\/(?:api|auth)\//.test(url.pathname) || url.pathname === '/sw.js';
// a redirected response cannot answer a navigation, so keep its body under a plain Response
const plain = r => (r.redirected ? r.blob().then(b => new Response(b, { status: r.status, statusText: r.statusText, headers: r.headers })) : r);
const wantsFull = () => caches.open(META).then(c => c.match(FULL)).then(Boolean);

async function put(cache, key, res) { if (res && res.ok && res.type === 'basic') await cache.put(key, await plain(res.clone())); return res; }
// Download `urls` into the current cache, reusing identical hashed assets from older caches. Reports progress to `tell`.
async function fill(urls, tell = () => {}) {
  const cache = await caches.open(CACHE), old = (await caches.keys()).filter(k => k.startsWith('kd-v-') && k !== CACHE);
  let done = 0, failed = 0; const queue = [...urls];
  const one = async u => {
    if (!(await cache.match(u))) {
      let hit = null; if (u.includes('/assets/')) for (const k of old) { hit = await (await caches.open(k)).match(u); if (hit) break; }
      if (hit) await cache.put(u, hit);
      else { try { const r = await fetch(u, { cache: 'no-cache' }); if (r.ok || (u === PAGE_404 && r.status === 404)) await cache.put(u, await plain(r)); else failed++; } catch { failed++; } } // the not-found page answers 404 by design
    }
    done++; if (done % 20 === 0 || done === urls.length) tell({ type: 'kd-offline-progress', done, total: urls.length });
  };
  await Promise.all(Array.from({ length: 6 }, async () => { while (queue.length) await one(queue.shift()); })); // 6 at a time
  return { done, failed };
}
const broadcast = msg => clients.matchAll({ includeUncontrolled: true }).then(cs => cs.forEach(c => c.postMessage(msg)));

self.addEventListener('install', e => {
  e.waitUntil(fill(BUILD.core).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    if (await wantsFull()) await fill(BUILD.all, broadcast); // before the old caches go: their unchanged assets are reused
    for (const k of await caches.keys()) if (k.startsWith('kd-v-') && k !== CACHE) await caches.delete(k);
    await clients.claim();
  })());
});

self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || skip(url)) return;
  if (req.mode === 'navigate') {
    e.respondWith((async () => {
      const cache = await caches.open(CACHE);
      try { return await put(cache, url.pathname, await fetch(req)); } catch {
        return (await cache.match(url.pathname)) || (await cache.match(PAGE_404)) || new Response('You are offline, and this page was not saved for offline use.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
      }
    })());
    return;
  }
  e.respondWith((async () => {
    const cache = await caches.open(CACHE), hit = await cache.match(req, { ignoreVary: true });
    if (hit && url.pathname.startsWith('/assets/')) return hit;
    const net = fetch(req).then(r => put(cache, req, r)).catch(() => null);
    if (hit) { e.waitUntil(net); return hit; }
    return (await net) || Response.error();
  })());
});

self.addEventListener('message', e => {
  const m = e.data || {}, reply = msg => e.source && e.source.postMessage(msg);
  if (m.type === 'kd-offline-status') e.waitUntil((async () => {
    const cache = await caches.open(CACHE); let have = 0;
    for (const u of BUILD.all) if (await cache.match(u)) have++;
    reply({ type: 'kd-offline-status', full: await wantsFull(), have, total: BUILD.all.length, bytes: BUILD.bytes });
  })());
  if (m.type === 'kd-offline-save') e.waitUntil((async () => {
    await (await caches.open(META)).put(FULL, new Response('1'));
    const r = await fill(BUILD.all, reply);
    reply({ type: 'kd-offline-done', ...r, total: BUILD.all.length });
  })());
  if (m.type === 'kd-offline-remove') e.waitUntil((async () => {
    await (await caches.open(META)).delete(FULL);
    await caches.delete(CACHE); await fill(BUILD.core);
    reply({ type: 'kd-offline-removed' });
  })());
});
