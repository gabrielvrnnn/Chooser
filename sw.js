// Chooser hors ligne et instantané.
// Stratégie : on répond tout de suite avec la copie en cache, et on télécharge la nouvelle
// version en arrière-plan (elle sera utilisée à l'ouverture suivante).
// ➜ Pense à changer le numéro de version à chaque mise en ligne.
const CACHE = 'chooser-v5';
const CORE = ['./', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE.map(u => new Request(u, { cache: 'reload' })))));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  const nav = req.mode === 'navigate';
  const key = nav ? './' : req;   // toutes les ouvertures de la page partagent la même copie

  e.respondWith(caches.open(CACHE).then(async cache => {
    const cached = await cache.match(key, { ignoreSearch: nav });
    const network = fetch(req, { cache: 'no-cache' }).then(r => {
      if (r.ok && r.type === 'basic') cache.put(key, r.clone());   // jamais d'erreur 404/500 en cache
      return r;
    }).catch(() => null);
    if (cached) { e.waitUntil(network); return cached; }
    return (await network) || (nav && await cache.match('./')) || Response.error();
  }));
});
