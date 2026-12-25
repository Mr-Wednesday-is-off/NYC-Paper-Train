// NYC Paper Train service worker: works offline after the first visit.
// App files: network first (so updates arrive), cache as fallback.
// Map sheets and building tiles: cache first (their URLs carry a version).
const SHELL = 'npt-shell-v21';
const DATA = 'npt-data-v1';
const FONTS = 'npt-fonts-v1';
const CORE = ['./', 'index.html', 'app.js', 'life.js', 'scenes.js', 'scenes2.js', 'scenes3.js', 'scenes4.js', 'scenes5.js', 'voice.js', 'voiceclips.js', 'look.js', 'content.js', 'facts.js', 'landmarks.js', 'stories.js', 'transit.js', 'boroughs.js', 'neighborhoods.js', 'why.js', 'battles.js', 'chapters.js', 'lucky.js', 'music.js', 'manifest.webmanifest',
  'vendor/three.module.min.js', 'vendor/OrbitControls.js', 'vendor/loaders/GLTFLoader.js', 'vendor/utils/BufferGeometryUtils.js', 'vendor/libs/meshopt_decoder.module.js', 'data/lines.json', 'data/world.json', 'data/boroughs.json', 'data/height.png', 'data/boats.json',
  'icons/icon-192.png', 'icons/icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(SHELL).then(c => Promise.all(CORE.map(u => c.add(u).catch(() => null)))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => ![SHELL, DATA, FONTS].includes(k)).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

async function networkFirst(req) {
  const c = await caches.open(SHELL);
  try {
    const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 6000);
    const r = await fetch(req, { signal: ctl.signal }); clearTimeout(t);
    if (r.ok) c.put(req, r.clone());
    return r;
  } catch (err) {
    const hit = await c.match(req, { ignoreSearch: true });
    if (hit) return hit;
    if (req.mode === 'navigate') { const idx = await c.match('index.html'); if (idx) return idx; }
    throw err;
  }
}
async function cacheFirst(req, name, limit) {
  const c = await caches.open(name);
  const hit = await c.match(req);
  if (hit) return hit;
  const r = await fetch(req);
  if (r.ok || r.type === 'opaque') {
    c.put(req, r.clone());
    if (limit) c.keys().then(ks => { if (ks.length > limit) for (const k of ks.slice(0, ks.length - limit)) c.delete(k); });
  }
  return r;
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === location.origin) {
    if (/\/data\/(bldg|maps|models|voice)\//.test(url.pathname) && !url.pathname.endsWith('manifest.json')) e.respondWith(cacheFirst(req, DATA, 700));
    else e.respondWith(networkFirst(req));
  } else if (/fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) {
    e.respondWith(cacheFirst(req, FONTS, 40));
  }
});
