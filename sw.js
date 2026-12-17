// Gym log offline cache. Bump VERSION when the app files change.
const VERSION = 'gymlog-v12';
const CORE = ['./', 'index.html', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION && k !== 'gymlog-photos').map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  // The app page: try the network first so updates arrive, fall back to the saved copy offline.
  if (r.mode === 'navigate' || (u.origin === location.origin && /\/(index\.html)?$/.test(u.pathname))) {
    e.respondWith(fetch(r).then(res => { const c = res.clone(); caches.open(VERSION).then(x => x.put('index.html', c)); return res; })
      .catch(() => caches.match('index.html')));
    return;
  }
  // Exercise photos and fonts: use the saved copy, fetch and save it the first time.
  if (u.hostname === 'raw.githubusercontent.com' || u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com' || u.origin === location.origin) {
    e.respondWith(caches.match(r).then(hit => hit || fetch(r).then(res => {
      if (res.ok || res.type === 'opaque') { const c = res.clone(); caches.open(u.origin === location.origin ? VERSION : 'gymlog-photos').then(x => x.put(r, c)); }
      return res;
    })));
  }
});
