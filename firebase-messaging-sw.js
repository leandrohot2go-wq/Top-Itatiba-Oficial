importScripts('https://www.gstatic.com/firebasejs/10.8.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.8.0/firebase-messaging-compat.js');

firebase.initializeApp({
  apiKey: "AIzaSyAv6nXf5AwTgMh2R5cny0GqoABavJn4kVI",
  authDomain: "radiotopitatiba-1cd4d.firebaseapp.com",
  projectId: "radiotopitatiba-1cd4d",
  storageBucket: "radiotopitatiba-1cd4d.firebasestorage.app",
  messagingSenderId: "120739759000",
  appId: "1:120739759000:web:8f210171327411972b61ed",
  measurementId: "G-0ETWMEXNYE"
});

const messaging = firebase.messaging();

// Padrão de vibração do aviso do painel: forte o bastante pra perceber
// no bolso, sem virar sirene. O mesmo padrão vai no payload do servidor
// (webpush.notification.vibrate) — ver especificação no relatório.
const VIBRATE_AVISO = [300, 120, 300, 120, 500];

messaging.onBackgroundMessage((payload) => {
  // Com payload "notification" (o que o Push.gs envia hoje), quem exibe
  // é o próprio SDK do Firebase, usando as opções de
  // webpush.notification do servidor. Mostrar de novo aqui duplicaria o
  // aviso — e era justamente a exibição automática, sem vibrate e sem
  // silent:false no servidor, que chegava muda e sem vibrar.
  if (payload && payload.notification) return;

  // Mensagem só de dados (data-only): nada é exibido se não mostrarmos
  // aqui, então mostramos com todas as opções de chamar atenção.
  const d = (payload && payload.data) || {};
  const notificationTitle = d.title || '📻 Rádio Top Itatiba';
  // Tag única por aviso: cada aviso é uma notificação nova (vibra/toca
  // de novo e não substitui o anterior em silêncio). Se o servidor
  // mandar aviso_id/tag, usa ele — assim uma reentrega do mesmo aviso
  // substitui em vez de duplicar, e o renotify faz alertar de novo.
  const tag = d.tag || (d.aviso_id ? 'top-aviso-' + d.aviso_id
    : 'top-aviso-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8));
  const notificationOptions = {
    body: d.body || '',
    icon: d.icon || 'icon-aviso.png',
    // Badge = ícone da barra de status: silhueta branca com
    // transparência (sino). Logo opaco aqui vira ponto branco.
    badge: 'badge-aviso.png',
    tag: tag,
    renotify: true,
    // Aviso do painel fica até a pessoa tocar/dispensar (onde o
    // navegador respeita; no Android pode ser ignorado).
    requireInteraction: true,
    // silent:false é o que pede som/vibração ao sistema. O campo
    // "sound" só é respeitado por poucos navegadores (Chrome/Android
    // ignora e usa o som do canal de notificação do aparelho); vai
    // como reforço, sem depender dele.
    silent: false,
    sound: d.sound || 'default',
    vibrate: VIBRATE_AVISO,
    timestamp: Date.now(),
    actions: [{ action: 'abrir', title: '▶ Ouvir agora' }],
    data: { url: d.url || './index.html', aviso_id: d.aviso_id || '' }
  };
  return self.registration.showNotification(notificationTitle, notificationOptions);
});
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const destino = (event.notification.data && event.notification.data.url) || './index.html';
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((lista) => {
      for (const c of lista) {
        if (new URL(c.url).origin === self.location.origin && !/\/admin(\.html|\/)/.test(new URL(c.url).pathname) && 'focus' in c) return c.focus();
      }
      return clients.openWindow(destino);
    })
  );
});
