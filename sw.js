// Rádio Top Itatiba — Service Worker v15
// v14: metadados com retry rapido e fontes em paralelo, capa validada (sem quadro preto), visualizador independente de metadado.
// v13: modo leve não derruba mais celular capaz (clipe/animações de volta).
// v9: ícones de notificação próprios (badge nota/sino + icon-aviso)
// no cache, pra barra de status não mostrar ponto branco.
// v8: clique em notificação não foca a janela do admin (/admin/).
// v7: volta o logo original (logo.png) como ícone do app.
// v5: arquivos de push/manifesto
// fora do cache, pra atualização chegar sem ficar presa em versão velha.
// v4: separação total do app admin (mesma origem): só apaga caches
// top-itatiba-* antigos (nunca top-admin-*) e não intercepta
// admin.html nem arquivos do painel.
// v2: HTML sempre da rede (sem cache velho no celular), cache só de
// arquivos do próprio site, e nunca intercepta streaming/APIs externas.
// v3: atualização silenciosa — o SW novo NÃO toma a página aberta nem
// força reload (sem clients.claim); ele assume na próxima abertura
// natural do app, pra não "abrir de novo" na cara do ouvinte.
const cacheName = 'top-itatiba-v15';

const staticAssets = [
  './top1.jpg',
  './banner.jpg',
  './logo.png',
  './badge-musica.png',
  './badge-aviso.png',
  './icon-aviso.png'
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
      .then(keys => Promise.all(keys.filter(k => k.startsWith('top-itatiba-') && k !== cacheName).map(k => caches.delete(k))))
      // Sem clients.claim(): quem já está ouvindo continua na versão
      // atual até fechar/abrir o app por conta própria.
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  const url = new URL(req.url);

  // Só mexe em GET do próprio site. Streaming, YouTube, Invidious,
  // planilha e qualquer API externa passam direto, sem interferência.
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  // Painel admin é outro app: nunca interceptar nem cachear aqui.
  if (/\/(admin\.html|manifest-admin\.json|sw-admin\.js|icon-admin[^/]*|manifest\.json|firebase-messaging-sw\.js)$/.test(url.pathname)) return;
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

// Clique na notificação (música/push): foca o app aberto ou abre o site.
self.addEventListener('notificationclick', event => {
  event.notification.close();
  const destino = (event.notification.data && event.notification.data.url) || './index.html';
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then(lista => {
      for (const c of lista) {
        if (new URL(c.url).origin === self.location.origin && !/\/admin(\.html|\/)/.test(new URL(c.url).pathname) && 'focus' in c) return c.focus();
      }
      return clients.openWindow(destino);
    })
  );
});
