import "server-only";
import { and, asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { ejercicio } from "@/db/schema";

export async function obtenerEjercicios(userId: string, fecha: string) {
  return db
    .select()
    .from(ejercicio)
    .where(and(eq(ejercicio.userId, userId), eq(ejercicio.fecha, fecha)))
    .orderBy(asc(ejercicio.creadoEn), asc(ejercicio.id));
}
