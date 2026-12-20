self.addEventListener('push', event => {
  const { title, body } = event.data.json();

  event.waitUntil(self.registration.showNotification(title, { body, icon: '/icon-192.png' }));
});

self.addEventListener('notificationclick', event => {
  event.notification.close();

  event.waitUntil(
    self.clients
      .matchAll({ type: 'window' })
      .then(([client]) =>
        client
          ? client.navigate('/').then(opened => opened?.focus())
          : self.clients.openWindow('/'),
      ),
  );
});
