// Service worker: lets the installed app open with no connection.
// - The app shell (page, install help, manifest, icons) is saved at install, so the very first visit is enough
//   to open the app offline later.
// - Pages and shell files: network first, so a new version shows up as soon as there is a connection; the saved
//   copy is used offline.
// - The AI files in ai/ (about 47 MB, they rarely change): saved on first use, never at install.
// Paths are relative to this file, so the same worker runs at /park.ai/ on GitHub Pages and at / locally.
const CACHE = 'park-ai-v2';
// Other projects on kell-enow.github.io share this origin and its Cache Storage: only Park.AI's own old caches are removed.
const OLD = k => k !== CACHE && (k === 'west-deck-v1' || k.startsWith('park-ai-'));
const SHELL = ['./', 'install.html', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(keys => Promise.all(keys.filter(OLD).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  const save = res => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); } return res; };
  if (url.pathname.includes('/ai/'))
    e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(save)));
  else // offline: the saved copy of this file, or the app page for any other page address (e.g. ./?report=parked)
    e.respondWith(fetch(e.request).then(save).catch(() => caches.match(e.request, { ignoreSearch: true })
      .then(hit => hit || (e.request.mode === 'navigate' ? caches.match('./') : Response.error()))));
});
