// Service Worker de notificaciones · Pedidos Flash Nirgua (Choferes)
self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

// Clic en notificación del sistema: enfoca la app y abre el pedido si aplica
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const data = event.notification.data || {};
  const pedidoId = data.pedidoId || null;

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) {
          client.focus();
          client.postMessage({ type: 'ABRIR_PEDIDO', pedidoId });
          return;
        }
      }
      if (self.clients.openWindow) {
        const targetUrl = pedidoId ? `./?pedido=${encodeURIComponent(pedidoId)}` : './';
        return self.clients.openWindow(targetUrl);
      }
    })
  );
});

// Listo para Web Push (VAPID) cuando se envíe desde PocketBase / Cloudflare Worker
self.addEventListener('push', (event) => {
  let payload = {
    title: 'Pedidos Flash · Nuevo pedido disponible',
    body: 'Toca para ver la carrera disponible en Nirgua.',
    pedidoId: null
  };

  if (event.data) {
    try {
      const json = event.data.json();
      payload = { ...payload, ...json };
    } catch (e) {
      payload.body = event.data.text() || payload.body;
    }
  }

  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      tag: payload.tag || (payload.pedidoId ? `pf-pedido-${payload.pedidoId}` : 'pedidos-flash-chofer'),
      renotify: true,
      requireInteraction: true,
      vibrate: [220, 100, 220, 100, 320],
      data: { pedidoId: payload.pedidoId }
    })
  );
});
