// L'application s'ouvre tout de suite, même sans réseau : ses fichiers sont gardés sur le téléphone, version par version.
// Les données (/api) et les passeports (/p) passent toujours par le réseau.
const V = 'dev', NOM = 'ca-app-' + V, F = ['/', '/app.css', '/app.js', '/base.js', '/scene.js', '/photo.js', '/son.js', '/studio.js', '/analyse.js', '/capteur.js', '/archivo.woff2', '/img/logo-blanc.webp'];
addEventListener('install', (e) => { e.waitUntil(caches.open(NOM).then((c) => c.addAll(F.map((u) => new Request(u, { cache: 'reload' }))))); skipWaiting(); });
addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((l) => Promise.all(l.filter((k) => k !== NOM && k !== 'ca-scene').map((k) => caches.delete(k)))).then(() => clients.claim())); });
addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (V === 'dev' || e.request.method !== 'GET' || u.origin !== location.origin || !F.includes(u.pathname)) return;
  e.respondWith(caches.open(NOM).then((c) => c.match(u.pathname)).then((r) => r || fetch(e.request)));
});
