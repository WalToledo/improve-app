"use client";

import { useEffect, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { type Aviso, NOMBRE_AVISO } from "@/lib/avisos/calculo";
import { avisoDePrueba, guardarAviso, guardarSuscripcion, quitarSuscripcion } from "./avisos-acciones";

type Estado = "cargando" | "sin-soporte" | "apagado" | "bloqueado" | "activo";

function claveServidor(base64: string) {
  const b64 = (base64 + "=".repeat((4 - (base64.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/");
  return Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
}

export function Avisos({ avisos: iniciales }: { avisos: Aviso[] }) {
  const [estado, setEstado] = useState<Estado>("cargando");
  const [avisos, setAvisos] = useState(iniciales);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [pendiente, iniciar] = useTransition();

  useEffect(() => {
    // En iPhone, PushManager solo existe con la app instalada en el inicio (iOS 16.4+).
    if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
      queueMicrotask(() => setEstado("sin-soporte"));
      return;
    }
    navigator.serviceWorker
      .register("/sw.js", { scope: "/", updateViaCache: "none" })
      .then((reg) => reg.pushManager.getSubscription())
      .then((sub) => setEstado(sub ? "activo" : Notification.permission === "denied" ? "bloqueado" : "apagado"))
      .catch(() => setEstado("sin-soporte"));
  }, []);

  const activar = () =>
    iniciar(async () => {
      setMensaje(null);
      try {
        const reg = await navigator.serviceWorker.ready;
        const sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: claveServidor(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!),
        });
        await guardarSuscripcion(sub.toJSON());
        setEstado("activo");
      } catch {
        setEstado(Notification.permission === "denied" ? "bloqueado" : "apagado");
        if (Notification.permission !== "denied") setMensaje("No se pudieron activar. Probá de nuevo.");
      }
    });

  const desactivar = () =>
    iniciar(async () => {
      const sub = await (await navigator.serviceWorker.ready).pushManager.getSubscription();
      if (sub) {
        await quitarSuscripcion(sub.endpoint);
        await sub.unsubscribe();
      }
      setEstado("apagado");
    });

  const probar = () =>
    iniciar(async () => {
      const n = await avisoDePrueba();
      setMensaje(n > 0 ? "Listo, te mandé un aviso de prueba." : "No llegó a ningún dispositivo. Desactivá y volvé a activar.");
    });

  const cambiar = (a: Aviso, cambio: Partial<Aviso>) => {
    const nuevo = { ...a, ...cambio };
    setAvisos((as) => as.map((x) => (x.tipo === a.tipo ? nuevo : x)));
    iniciar(async () => setAvisos(await guardarAviso({ tipo: nuevo.tipo, activo: nuevo.activo, hora: nuevo.hora })));
  };

  return (
    <div className="flex flex-col gap-4">
      {estado === "sin-soporte" && (
        <p className="text-muted">
          Para recibir avisos, agregá la app a tu pantalla de inicio (en Safari: Compartir → Agregar a inicio) y abrila desde
          ahí.
        </p>
      )}
      {estado === "bloqueado" && (
        <p className="text-muted">
          Los avisos están bloqueados. Habilitalos en Ajustes → Notificaciones → Improve.
        </p>
      )}
      {estado === "apagado" && (
        <Button onClick={activar} loading={pendiente}>
          Activar avisos
        </Button>
      )}
      {estado === "activo" && (
        <>
          <ul aria-label="Avisos" className="flex flex-col">
            {avisos.map((a) => (
              <li key={a.tipo} className="flex items-center gap-3 border-t border-line py-3 first:border-t-0">
                <label className="flex flex-1 items-center gap-3">
                  <input
                    type="checkbox"
                    checked={a.activo}
                    onChange={(e) => cambiar(a, { activo: e.target.checked })}
                    className="size-5 accent-brand"
                  />
                  <span className={a.activo ? "" : "text-muted"}>{NOMBRE_AVISO[a.tipo]}</span>
                </label>
                <input
                  type="time"
                  aria-label={`Hora de ${NOMBRE_AVISO[a.tipo]}`}
                  value={a.hora}
                  disabled={!a.activo}
                  onChange={(e) => e.target.value && cambiar(a, { hora: e.target.value })}
                  className="num rounded-control bg-surface-2 px-3 py-2 text-base disabled:opacity-50"
                />
              </li>
            ))}
          </ul>
          <p className="text-sm text-muted">Las comidas solo avisan si todavía no cargaste nada en esa comida.</p>
          <div className="flex gap-3">
            <Button variant="secondary" onClick={probar} loading={pendiente} className="flex-1">
              Probar
            </Button>
            <Button variant="ghost" onClick={desactivar} disabled={pendiente}>
              Desactivar
            </Button>
          </div>
        </>
      )}
      {mensaje && (
        <p role="status" className="text-sm text-muted">
          {mensaje}
        </p>
      )}
    </div>
  );
}
