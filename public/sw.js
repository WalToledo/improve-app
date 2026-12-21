// Service worker mínimo: solo notificaciones push (sin caché offline).
self.addEventListener("push", (event) => {
  const datos = event.data ? event.data.json() : {};
  event.waitUntil(
    self.registration.showNotification(datos.title || "Improve", {
      body: datos.body,
      icon: "/icon-192.png",
      data: { url: datos.url || "/" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = new URL(event.notification.data?.url || "/", self.location.origin).href;
  event.waitUntil(
    (async () => {
      const ventanas = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      for (const v of ventanas) {
        try {
          await v.focus();
          await v.navigate(url);
          return;
        } catch {
          // Ventana no controlada: abrir una nueva.
        }
      }
      await self.clients.openWindow(url);
    })(),
  );
});
