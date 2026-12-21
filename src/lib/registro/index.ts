import "server-only";
import { and, asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { registro } from "@/db/schema";

export async function obtenerRegistros(userId: string, fecha: string) {
  return db
    .select()
    .from(registro)
    .where(and(eq(registro.userId, userId), eq(registro.fecha, fecha)))
    .orderBy(asc(registro.creadoEn), asc(registro.id));
}
