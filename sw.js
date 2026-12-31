/* Taiyeba Boutique service worker v17.
   Old cached (emerald/green) pages must never paint again:
   on activation every old cache is deleted and open pages reload once
   so they render the current white page from the network.
   Navigations are network-only (never served from cache). */
const CACHE = 'taiyeba-boutique-v17';
const IMG_CACHE = 'taiyeba-images-v17';
self.addEventListener('install', (e) => { e.waitUntil(self.skipWaiting()); });
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== IMG_CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
    const clients = await self.clients.matchAll({ type: 'window' });
    for (const client of clients) {
      try { await client.navigate(client.url); } catch (err) { /* page will refresh on next load */ }
    }
  })());
});
function trim(cacheName, max) {
  caches.open(cacheName).then((c) => c.keys()).then((keys) => {
    if (keys.length > max) {
      caches.open(cacheName).then((c) => { keys.slice(0, keys.length - max).forEach((k) => c.delete(k)); });
    }
  }).catch(() => {});
}
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) {
    const dest = e.request.destination;
    if (dest !== 'image' && dest !== 'font') return;
    e.respondWith(caches.open(IMG_CACHE).then((cache) => cache.match(e.request).then((hit) => {
      const net = fetch(e.request).then((res) => {
        if (res && (res.ok || res.type === 'opaque')) {
          cache.put(e.request, res.clone()).then(() => trim(IMG_CACHE, 140)).catch(() => {});
        }
        return res;
      }).catch(() => hit);
      return hit || net;
    })));
    return;
  }
  /* Same-origin: network only, no cached page ever. */
  e.respondWith(fetch(e.request));
});
