import "server-only";
import { and, eq, inArray, sql } from "drizzle-orm";
import { sendNotification, setVapidDetails } from "web-push";
import { db } from "@/db";
import { aviso, peso, suscripcionPush } from "@/db/schema";
import { diaSemana, fechaDelDia, minutosDelDia } from "@/lib/fecha";
import { obtenerMetaActual } from "@/lib/meta";
import { obtenerRegistros } from "@/lib/registro";
import { NOMBRE_COMIDA, totalesDia, type Comida } from "@/lib/registro/calculo";
import { type Aviso, avisosQueTocan, completarAvisos, type TipoAviso } from "./calculo";

export type Mensaje = { title: string; body: string; url: string };

export async function obtenerAvisos(userId: string): Promise<Aviso[]> {
  const filas = await db.select().from(aviso).where(eq(aviso.userId, userId));
  return completarAvisos(filas);
}

let vapidListo = false;
function configurarVapid() {
  if (vapidListo) return;
  const publica = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privada = process.env.VAPID_PRIVATE_KEY;
  if (!publica || !privada) throw new Error("Faltan NEXT_PUBLIC_VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY");
  setVapidDetails(process.env.VAPID_SUBJECT ?? "https://improve-app-roan.vercel.app", publica, privada);
  vapidListo = true;
}

/** Manda a todas las suscripciones del usuario; borra las vencidas (404/410). Devuelve cuántas llegaron. */
export async function enviarA(userId: string, mensaje: Mensaje): Promise<number> {
  configurarVapid();
  const subs = await db.select().from(suscripcionPush).where(eq(suscripcionPush.userId, userId));
  const resultados = await Promise.allSettled(
    subs.map((s) =>
      sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(mensaje), {
        TTL: 60 * 60,
      }),
    ),
  );
  const vencidas = subs.filter((_, i) => {
    const r = resultados[i];
    return r.status === "rejected" && [404, 410].includes((r.reason as { statusCode?: number }).statusCode ?? 0);
  });
  if (vencidas.length) await db.delete(suscripcionPush).where(inArray(suscripcionPush.id, vencidas.map((s) => s.id)));
  resultados.forEach((r) => r.status === "rejected" && console.error("push falló", (r.reason as Error).message));
  return resultados.filter((r) => r.status === "fulfilled").length;
}

const fmt = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 0 });

async function mensajeDe(tipo: TipoAviso, userId: string, fecha: string): Promise<Mensaje> {
  if (tipo === "peso") return { title: "Hora de pesarte", body: "Es lunes: anotá tu peso para ajustar la meta.", url: "/perfil" };
  if (tipo === "resumen") {
    const [items, meta] = await Promise.all([obtenerRegistros(userId, fecha), obtenerMetaActual(userId)]);
    const t = totalesDia(items);
    const kcal = meta ? `${fmt.format(t.kcal)} de ${fmt.format(meta.kcal)} kcal` : `${fmt.format(t.kcal)} kcal`;
    return { title: "Tu día", body: `${kcal} · ${fmt.format(t.proteina)} g de proteína`, url: "/" };
  }
  const nombre = NOMBRE_COMIDA[tipo].toLowerCase();
  return { title: `¿Cargaste ${tipo === "merienda" || tipo === "cena" ? "la" : "el"} ${nombre}?`, body: `Todavía no anotaste nada en ${nombre}.`, url: "/agregar" };
}

/** Revisa los avisos de cada usuario suscripto y manda los que tocan. Idempotente por día y tipo. */
export async function procesarAvisos(instante = new Date()) {
  const fecha = fechaDelDia(instante);
  const ahora = { fecha, minutos: minutosDelDia(instante), diaSemana: diaSemana(fecha) };
  const usuarios = await db.selectDistinct({ userId: suscripcionPush.userId }).from(suscripcionPush);
  const enviados: { userId: string; tipo: TipoAviso }[] = [];

  for (const { userId } of usuarios) {
    const [avisos, items, [pesoHoy]] = await Promise.all([
      obtenerAvisos(userId),
      obtenerRegistros(userId, fecha),
      db.select({ id: peso.id }).from(peso).where(and(eq(peso.userId, userId), eq(peso.fecha, fecha))),
    ]);
    const tocan = avisosQueTocan(avisos, ahora, {
      comidasCargadas: new Set(items.map((i) => i.comida as Comida)),
      pesoHoy: Boolean(pesoHoy),
    });
    for (const tipo of tocan) {
      const a = avisos.find((x) => x.tipo === tipo)!;
      // Marcar antes de mandar: si dos corridas se solapan, solo una manda.
      const marcadas = await db
        .insert(aviso)
        .values({ userId, tipo, activo: a.activo, hora: a.hora, ultimoEnvio: fecha })
        .onConflictDoUpdate({
          target: [aviso.userId, aviso.tipo],
          set: { ultimoEnvio: fecha },
          setWhere: sql`${aviso.ultimoEnvio} is distinct from ${fecha}`,
        })
        .returning({ tipo: aviso.tipo });
      if (!marcadas.length) continue;
      await enviarA(userId, await mensajeDe(tipo, userId, fecha));
      enviados.push({ userId, tipo });
    }
  }
  return enviados;
}
