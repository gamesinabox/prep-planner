/* Service worker. Bump VERSION on every deploy: that changes this file, which is what makes phones
   fetch the new app and show the "Updated, reload" notice. */
const VERSION = 'prepapp-v2';
const CORE = ['./', 'index.html', 'styles.css', 'app.js', 'manifest.webmanifest',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png', 'weeks/index.json'];

self.addEventListener('install', e => {
  // No skipWaiting here: the page asks for it when the user taps "Reload", so a recipe is never reloaded mid-cook.
  e.waitUntil((async () => {
    // One-time hand-over from the old Aldi Prep Planner (cache 'prep-v4'): take over straight away so its
    // page reloads into this app. After that, updates wait for the user to tap "Reload".
    if (await caches.has('prep-v4')) self.skipWaiting();
    const c = await caches.open(VERSION);
    await c.addAll(CORE.map(u => new Request(u, { cache: 'reload' })));
    try {
      const idx = await (await fetch('weeks/index.json', { cache: 'reload' })).json();
      const names = (Array.isArray(idx) ? idx : idx.weeks || []).map(n => String(n).replace(/\.json$/, ''));
      await Promise.all(names.map(n => c.add(new Request(`weeks/${n}.json`, { cache: 'reload' })).catch(() => {})));
    } catch (err) { /* a bad index must not block the install */ }
  })());
});

self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION && k.startsWith('prep')).map(k => caches.delete(k)))).then(() => self.clients.claim())
));

self.addEventListener('message', e => {
  if (e.data === 'skip') self.skipWaiting();
  else if (e.data === 'version' && e.ports[0]) e.ports[0].postMessage(VERSION);   // shown in the page footer
});

// Cache first, then refresh in the background.
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  const nav = req.mode === 'navigate';
  const key = nav ? new Request('index.html') : req;          // ?date=... and ./ all use the one cached page
  e.respondWith((async () => {
    const c = await caches.open(VERSION);
    const hit = await c.match(key, { ignoreSearch: true });
    const net = fetch(nav ? new Request('index.html', { cache: 'no-cache' }) : new Request(req, { cache: 'no-cache' }))
      .then(r => { if (r.ok) c.put(key, r.clone()); return r; })
      .catch(() => null);
    if (hit) { e.waitUntil(net); return hit; }
    return (await net) || Response.error();
  })());
});
