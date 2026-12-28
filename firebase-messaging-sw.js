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

messaging.onBackgroundMessage((payload) => {
  const n = payload.notification || payload.data || {};
  const notificationTitle = n.title || '📻 Rádio Top Itatiba';
  const notificationOptions = {
    body: n.body || '',
    icon: 'logo.png',
    badge: 'logo.png',
    tag: 'top-aviso',
    renotify: true,
    data: { url: (payload.data && payload.data.url) || './index.html' }
  };
  return self.registration.showNotification(notificationTitle, notificationOptions);
});
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const destino = (event.notification.data && event.notification.data.url) || './index.html';
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((lista) => {
      for (const c of lista) {
        if (new URL(c.url).origin === self.location.origin && !/admin\.html$/.test(new URL(c.url).pathname) && 'focus' in c) return c.focus();
      }
      return clients.openWindow(destino);
    })
  );
});
