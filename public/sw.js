// Lets the installed app open straight away and show its home screen without a connection.
// Always tries the network first, so an update to the server reaches every phone on the next open.
const CACHE = 'foghorn-shell-2';
const SHELL = ['/', '/base.css', '/play.css', '/icons.js', '/shared.js', '/boats.js', '/play.js', '/manifest.webmanifest', '/icons/icon-192.png',
  '/fonts/barlow-condensed-latin-500-normal.woff2', '/fonts/barlow-condensed-latin-700-normal.woff2', '/fonts/saira-stencil-one-latin-400-normal.woff2'];
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL))); });
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  const page = url.pathname.startsWith('/j/') ? '/' : url.pathname;
  if (e.request.method !== 'GET' || url.origin !== location.origin || !SHELL.includes(page)) return;
  e.respondWith(fetch(e.request).then((r) => {
    if (r.ok) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(page, copy)); }
    return r;
  }).catch(() => caches.match(page)));
});
