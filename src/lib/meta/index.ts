import "server-only";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { perfil, peso } from "@/db/schema";
import { fechaDelDia } from "@/lib/fecha";
import { calcularMeta } from "./calculo";

export async function obtenerPerfil(userId: string) {
  const [p] = await db.select().from(perfil).where(eq(perfil.userId, userId));
  return p ?? null;
}

export async function obtenerPesos(userId: string, limite = 10) {
  return db.select().from(peso).where(eq(peso.userId, userId)).orderBy(desc(peso.fecha)).limit(limite);
}

/** Meta del día con el último peso registrado; `null` si falta el perfil o algún peso. */
export async function obtenerMetaActual(userId: string) {
  const [p, [ultimo]] = await Promise.all([obtenerPerfil(userId), obtenerPesos(userId, 1)]);
  if (!p || !ultimo) return null;
  return calcularMeta(p, ultimo.kg, fechaDelDia());
}
