# 009 — Notificaciones

**Estado**: pendiente
**Depende de**: 004

## Objetivo

Recordatorios en el celular para no olvidarme de cargar las comidas ni de pesarme.

## Alcance

**Incluye**
- Activar notificaciones desde Perfil (botón: iOS solo permite pedir permiso tras un toque, y solo con la PWA instalada, iOS 16.4+).
- Recordatorio por comida si a su hora todavía no cargué esa comida ese día.
- Recordatorio semanal para pesarme.
- Resumen nocturno del día (opcional, apagado por defecto).
- Horarios e interruptores editables en Perfil.

**No incluye**
- Notificaciones por email o SMS, mensajes motivacionales, rachas.

## Diseño (a confirmar con docs al implementar)

- **Service worker** mínimo que reciba `push` y muestre la notificación; tocarla abre `/agregar?comida=…` o `/perfil`.
- **Web Push con VAPID**: claves en variables de entorno; la suscripción del navegador se guarda en una tabla `suscripcion_push` (userId, endpoint, claves). Si el envío devuelve 404/410, se borra.
- **Preferencias** en una tabla `aviso` (o columnas en `perfil`): por tipo, activo y hora (hora AR).
  - Defaults: desayuno 9:00, almuerzo 13:30, merienda 17:30, cena 21:30, pesarse lunes 8:00, resumen 22:30 (apagado).
- **Envío**: una tarea programada (Vercel Schedules) cada 15 min que revisa qué avisos tocan en esa franja (hora AR) y manda solo los que corresponden (p. ej. la comida todavía no tiene ítems hoy). Endpoint protegido con secreto.
- No repetir: registrar el último envío por tipo y día.

## Criterios de aceptación

1. Con la PWA instalada, activar desde Perfil pide permiso y queda suscripto.
2. A la hora de una comida sin ítems llega el recordatorio; si ya cargué esa comida, no.
3. El recordatorio de peso llega el día y hora elegidos.
4. Apagar un aviso o cambiar su hora se respeta en el siguiente envío.
5. Tocar la notificación abre la pantalla correspondiente.
6. Una suscripción vencida se limpia sola.

## Tests

- **Vitest**: qué avisos tocan para una hora y estado dado (franjas, días, comida ya cargada, ya enviado).
- **Playwright**: activar/desactivar y editar horarios en Perfil (el push real se prueba en el iPhone).

## Tareas

- [ ] Service worker + registro.
- [ ] Claves VAPID y tabla de suscripciones.
- [ ] Preferencias en Perfil.
- [ ] Lógica de qué avisar + tests.
- [ ] Tarea programada + endpoint de envío.
- [ ] Probar en el iPhone.
