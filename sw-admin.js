// Admin Top Itatiba — Service Worker do painel (PWA)
// Registrado com escopo só do admin.html, pra não brigar com o sw.js
// do site/app do ouvinte. Cache próprio (prefixo top-admin-): na
// ativação apaga só caches antigos do admin, nunca os do site.
const cacheName = 'top-admin-v2';

const staticAssets = [
  './admin.html',
  './manifest-admin.json',
  './icon-admin-192.png',
  './icon-admin-512.png',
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
      .then(keys => Promise.all(
        keys.filter(k => k.startsWith('top-admin-') && k !== cacheName)
            .map(k => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  const url = new URL(req.url);

  // Só mexe em GET do próprio site. Apps Script (planilha), Shoutcast
  // (audiência real) e qualquer API externa passam direto.
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  if (req.headers.has('range')) return;

  const isHTML = req.mode === 'navigate' || url.pathname.endsWith('.html');

  if (isHTML) {
    // Network-first de verdade: ignora o cache HTTP (GitHub Pages manda
    // max-age=600, que segurava a versão velha por até 10 min). Offline,
    // cai pra cópia em cache do painel.
    event.respondWith(
      fetch(req, { cache: 'no-cache' })
        .then(res => {
          const copia = res.clone();
          caches.open(cacheName).then(cache => cache.put(req, copia)).catch(() => {});
          return res;
        })
        .catch(() => caches.match(req).then(r => r || caches.match('./admin.html')))
    );
    return;
  }

  // Manifest/ícone/arquivos do painel: rede primeiro, cache de reserva.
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
