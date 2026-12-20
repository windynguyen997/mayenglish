// Lưu sẵn các file của app để mở được khi mất mạng.
const CACHE = 'mayenglish-v26';
const FILES = ['./', 'index.html', 'style.css', 'app.js', 'data.js', 'game.js', 'ipa.js', 'tr.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// Có mạng thì lấy bản mới nhất (và lưu lại), mất mạng thì mở bản đã lưu.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async c => {
    try { const r = await fetch(e.request, { cache: 'no-cache' }); if (r.ok) c.put(e.request, r.clone()); return r; }
    catch (x) { return (await c.match(e.request)) || Response.error(); }
  }));
});