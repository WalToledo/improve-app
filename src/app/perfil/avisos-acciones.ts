"use server";

import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { aviso, suscripcionPush } from "@/db/schema";
import { getSession } from "@/lib/auth";
import { enviarA, obtenerAvisos } from "@/lib/avisos";
import { TIPOS_AVISO } from "@/lib/avisos/calculo";

async function usuario() {
  const session = await getSession();
  if (!session) throw new Error("no autorizado");
  return session.user;
}

const Suscripcion = z.object({
  endpoint: z.url().max(2000),
  keys: z.object({ p256dh: z.string().min(1).max(500), auth: z.string().min(1).max(500) }),
});

export async function guardarSuscripcion(sub: unknown) {
  const user = await usuario();
  const s = Suscripcion.parse(sub);
  const valores = { userId: user.id, endpoint: s.endpoint, p256dh: s.keys.p256dh, auth: s.keys.auth };
  await db.insert(suscripcionPush).values(valores).onConflictDoUpdate({ target: suscripcionPush.endpoint, set: valores });
}

export async function quitarSuscripcion(endpoint: string) {
  const user = await usuario();
  await db.delete(suscripcionPush).where(and(eq(suscripcionPush.userId, user.id), eq(suscripcionPush.endpoint, endpoint)));
}

const Cambio = z.object({
  tipo: z.enum(TIPOS_AVISO),
  activo: z.boolean(),
  hora: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Hora inválida"),
});

export async function guardarAviso(cambio: z.input<typeof Cambio>) {
  const user = await usuario();
  const c = Cambio.parse(cambio);
  await db
    .insert(aviso)
    .values({ userId: user.id, ...c })
    .onConflictDoUpdate({ target: [aviso.userId, aviso.tipo], set: { activo: c.activo, hora: c.hora } });
  return obtenerAvisos(user.id);
}

export async function avisoDePrueba() {
  const user = await usuario();
  return enviarA(user.id, { title: "Improve", body: "Los avisos funcionan 🎉", url: "/" });
}
