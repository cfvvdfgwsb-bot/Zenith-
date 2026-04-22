self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('push', (event) => {
  const data = event.data.json();
  const options = {
    body: data.body,
    icon: 'https://picsum.photos/seed/zenith-logo/192/192',
    badge: 'https://picsum.photos/seed/zenith-logo/96/96'
  };
  event.waitUntil(self.registration.showNotification(data.title, options));
});
