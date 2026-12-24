// Works offline. App files: network first (3s), so fixes arrive. Big libraries and models: cache first.
const C = 'mech-4', APP = ['./', 'index.html', 'style.css', 'manifest.webmanifest', 'icon-180.png', 'icon-512.png', ...['main', 'store', 'audio', 'music', 'lines', 'mech', 'toon', 'stage', 'power', 'train', 'face', 'mission', 'play', 'boss', 'runner'].map(f => `js/${f}.js`)];
const BIG = ['three.module.js', 'three.core.js', 'RoundedBoxGeometry.js', 'BufferGeometryUtils.js', 'face-api.esm.js', ...['tiny_face_detector', 'face_landmark_68', 'face_recognition'].flatMap(m => [`models/${m}_model.bin`, `models/${m}_model-weights_manifest.json`])].map(f => 'vendor/' + f);
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll([...APP, ...BIG].map(u => new Request(u, { cache: 'reload' }))).then(() => fetch('voice/manifest.json', { cache: 'reload' })).then(async r => { if (r.ok) { const l = await r.clone().json(); await c.put('voice/manifest.json', r); await c.addAll(l.map(f => `voice/${f}.mp3`)); } })).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(C), hit = await c.match(e.request, { ignoreSearch: true }); if (hit && u.pathname.includes('/vendor/')) return hit;
    const net = fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; });
    if (!hit) return net; net.catch(() => {}); return Promise.race([net.catch(() => hit), new Promise(r => setTimeout(() => r(hit), 3000))]);
  })());
});
