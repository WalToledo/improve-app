import "server-only";
import { and, asc, between, desc, eq, ilike } from "drizzle-orm";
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

/** Fechas (YYYY-MM-DD) entre `desde` y `hasta` que tienen al menos un ítem. */
export async function diasConRegistro(userId: string, desde: string, hasta: string) {
  const filas = await db
    .selectDistinct({ fecha: registro.fecha })
    .from(registro)
    .where(and(eq(registro.userId, userId), between(registro.fecha, desde, hasta)));
  return filas.map((f) => f.fecha);
}

/** Mis alimentos que contienen `q`: favoritos primero, después recetas, después los más usados y recientes (30 sin búsqueda, 10 con). */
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
      favorito: alimentoPropio.favorito,
      receta: alimentoPropio.receta,
    })
    .from(alimentoPropio)
    .where(and(eq(alimentoPropio.userId, userId), ilike(alimentoPropio.nombre, patron)))
    .orderBy(desc(alimentoPropio.favorito), desc(alimentoPropio.receta), desc(alimentoPropio.usos), desc(alimentoPropio.ultimoUso))
    .limit(q.trim() ? 10 : 30);
}
