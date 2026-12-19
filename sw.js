/* מטמון למעטפת האפליקציה, כדי שתיפתח מהר וגם בלי חיבור. נתוני TMDB לא נשמרים כאן (האפליקציה שומרת אותם בעצמה). */
const VER = 'series-v23';
const SHELL = ['./', 'index.html', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png', 'icons/favicon.png'];
const POSTERS = 'series-posters-v1';

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VER).then(c => c.addAll(SHELL.map(u => new Request(u, {cache: 'reload'})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VER && k !== POSTERS).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET') return;
  // פוסטרים: מהמטמון קודם, ומתעדכנים ברקע
  if (url.hostname === 'image.tmdb.org') {
    e.respondWith(caches.open(POSTERS).then(async c => {
      const hit = await c.match(req);
      const net = fetch(req).then(r => { if (r.ok || r.type === 'opaque') c.put(req, r.clone()); return r; }).catch(() => hit);
      return hit || net;
    }));
    return;
  }
  if (url.origin !== location.origin) return; // TMDB, Firebase וכו': ישירות לרשת
  // הקבצים של האפליקציה: קודם הרשת (כדי לקבל גרסאות חדשות), ואם אין חיבור אז מהמטמון
  e.respondWith(fetch(req, {cache: 'no-store'}).then(r => { if (r.ok) { const copy = r.clone(); caches.open(VER).then(c => c.put(req, copy)); } return r; })
    .catch(() => caches.match(req, {ignoreSearch: true}).then(r => r || caches.match('index.html'))));
});
