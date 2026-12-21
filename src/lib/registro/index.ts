import "server-only";
import { and, asc, desc, eq, ilike } from "drizzle-orm";
import { db } from "@/db";
import { alimentoPropio, registro } from "@/db/schema";
import { normalizarNombre } from "./calculo";

export async function obtenerRegistros(userId: string, fecha: string) {
  return db
    .select()
    .from(registro)
    .where(and(eq(registro.userId, userId), eq(registro.fecha, fecha)))
    .orderBy(asc(registro.creadoEn), asc(registro.id));
}

/** Hasta 10 de Mis alimentos que contienen `q`, los más usados y recientes primero. */
export async function buscarAlimentosPropios(userId: string, q: string) {
  const patron = `%${normalizarNombre(q).replace(/[\\%_]/g, "\\$&")}%`;
  return db
    .select({
      id: alimentoPropio.id,
      nombre: alimentoPropio.nombre,
      gramos: alimentoPropio.gramosHabituales,
      kcal100: alimentoPropio.kcal100,
      proteina100: alimentoPropio.proteina100,
      carbos100: alimentoPropio.carbos100,
      grasa100: alimentoPropio.grasa100,
    })
    .from(alimentoPropio)
    .where(and(eq(alimentoPropio.userId, userId), ilike(alimentoPropio.nombre, patron)))
    .orderBy(desc(alimentoPropio.usos), desc(alimentoPropio.ultimoUso))
    .limit(10);
}
