// Rádio Top Itatiba — Service Worker v2
// v2: HTML sempre da rede (sem cache velho no celular), cache só de
// arquivos do próprio site, e nunca intercepta streaming/APIs externas.
const cacheName = 'top-itatiba-v2';

const staticAssets = [
  './top1.jpg',
  './banner.jpg',
  './logo.png'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(cacheName)
      .then(cache => cache.addAll(staticAssets))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== cacheName).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  const url = new URL(req.url);

  // Só mexe em GET do próprio site. Streaming, YouTube, Invidious,
  // planilha e qualquer API externa passam direto, sem interferência.
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  if (req.headers.has('range')) return;

  const isHTML = req.mode === 'navigate' || url.pathname.endsWith('.html') || url.pathname.endsWith('/');

  if (isHTML) {
    // Network-first de verdade: ignora o cache HTTP (GitHub Pages manda
    // max-age=600, que segurava a versão velha no celular por até 10 min).
    event.respondWith(
      fetch(req, { cache: 'no-cache' })
        .then(res => {
          const copia = res.clone();
          caches.open(cacheName).then(cache => cache.put(req, copia)).catch(() => {});
          return res;
        })
        .catch(() => caches.match(req))
    );
    return;
  }

  // Imagens/arquivos do site: rede primeiro, cache como reserva offline.
  event.respondWith(
    fetch(req)
      .then(res => {
        if (res.ok) {
          const copia = res.clone();
          caches.open(cacheName).then(cache => cache.put(req, copia)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req))
  );
});
