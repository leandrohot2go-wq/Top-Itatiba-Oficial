// Admin Top Itatiba — service worker antigo (escopo /admin.html).
// O painel mudou pra /admin/ (app separado). Este SW só limpa os
// caches antigos do admin e se desregistra, pra não servir a cópia
// velha do painel nem prender o redirecionamento do admin.html.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(k => k.startsWith('top-admin-')).map(k => caches.delete(k))
      ))
      .then(() => self.registration.unregister())
      .then(() => self.clients.matchAll({ type: 'window' }))
      .then(lista => lista.forEach(c => { if (/\/admin(\.html)?$/.test(new URL(c.url).pathname)) c.navigate('admin/'); }))
      .catch(() => {})
  );
});
