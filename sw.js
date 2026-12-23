// LÆ°u sáºµn cÃ¡c file cá»§a app Ä‘á»ƒ má»Ÿ Ä‘Æ°á»£c khi máº¥t máº¡ng.
const CACHE = 'mayenglish-v31';
const FILES = ['./', 'index.html', 'style.css', 'app.js', 'data.js', 'game.js', 'ipa.js', 'tr.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// CÃ³ máº¡ng thÃ¬ láº¥y báº£n má»›i nháº¥t (vÃ  lÆ°u láº¡i), máº¥t máº¡ng thÃ¬ má»Ÿ báº£n Ä‘Ã£ lÆ°u.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async c => {
    try { const r = await fetch(e.request, { cache: 'no-cache' }); if (r.ok) c.put(e.request, r.clone()); return r; }
    catch (x) { return (await c.match(e.request)) || Response.error(); }
  }));
});