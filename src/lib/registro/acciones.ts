"use server";

import { and, eq, sql } from "drizzle-orm";
import { refresh } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { alimentoPropio, registro } from "@/db/schema";
import { getSession } from "@/lib/auth";
import { fechaDelDia } from "@/lib/fecha";
import { COMIDAS, normalizarNombre } from "./calculo";

export type Resultado = { ok: true } | { ok: false; error: string };

const comida = z.enum(COMIDAS);
const fecha = z.iso.date().refine((f) => f >= "2000-01-01" && f <= fechaDelDia(), "Fecha inválida");
const gramos = z.number().positive("Los gramos tienen que ser mayores a 0").max(5000, "Demasiados gramos");
const valor = z.number().nonnegative().max(1000);
const fuente = z.enum(["foto", "texto", "off", "mis_alimentos"]);
export type Fuente = z.infer<typeof fuente>;

const ItemSchema = z.object({
  nombre: z.string().trim().min(1, "Cada ítem necesita un nombre").max(120),
  gramos,
  kcal100: valor,
  proteina100: valor,
  carbos100: valor,
  grasa100: valor,
  fuente: fuente.optional(), // si falta, la de la carga
});

const GuardarSchema = z.object({
  fecha,
  comida,
  fuente,
  items: z.array(ItemSchema).min(1, "Agregá al menos un ítem").max(50),
});
export type DatosGuardar = z.input<typeof GuardarSchema>;

async function usuarioId() {
  const session = await getSession();
  if (!session) throw new Error("no autorizado");
  return session.user.id;
}

const primerError = (e: z.ZodError) => e.issues[0]?.message ?? "Datos inválidos";

/** Inserta los ítems confirmados y los suma a "Mis alimentos" (upsert por nombre normalizado). */
export async function guardarItems(datos: DatosGuardar): Promise<Resultado> {
  const userId = await usuarioId();
  const r = GuardarSchema.safeParse(datos);
  if (!r.success) return { ok: false, error: primerError(r.error) };
  const { fecha, comida, fuente, items } = r.data;

  // Mismo nombre repetido en una carga: queda el último en Mis alimentos (un upsert no puede tocar dos veces la misma fila).
  const propios = new Map(items.map((i) => [normalizarNombre(i.nombre), i]));
  await db.transaction(async (tx) => {
    await tx.insert(registro).values(items.map((i) => ({ ...i, userId, fecha, comida, fuente: i.fuente ?? fuente })));
    await tx
      .insert(alimentoPropio)
      .values(
        [...propios].map(([nombre, { gramos, kcal100, proteina100, carbos100, grasa100 }]) => ({
          userId,
          nombre,
          kcal100,
          proteina100,
          carbos100,
          grasa100,
          gramosHabituales: gramos,
        })),
      )
      .onConflictDoUpdate({
        target: [alimentoPropio.userId, alimentoPropio.nombre],
        set: {
          kcal100: sql`excluded.kcal_100`,
          proteina100: sql`excluded.proteina_100`,
          carbos100: sql`excluded.carbos_100`,
          grasa100: sql`excluded.grasa_100`,
          gramosHabituales: sql`excluded.gramos_habituales`,
          usos: sql`${alimentoPropio.usos} + 1`,
          ultimoUso: sql`now()`,
        },
      });
  });
  refresh();
  return { ok: true };
}

const EditarSchema = z.object({ id: z.number().int().positive(), gramos, comida });

export async function editarItem(datos: z.input<typeof EditarSchema>): Promise<Resultado> {
  const userId = await usuarioId();
  const r = EditarSchema.safeParse(datos);
  if (!r.success) return { ok: false, error: primerError(r.error) };
  const { id, ...cambios } = r.data;
  const res = await db
    .update(registro)
    .set(cambios)
    .where(and(eq(registro.id, id), eq(registro.userId, userId)))
    .returning({ id: registro.id });
  if (res.length === 0) return { ok: false, error: "No encontré ese ítem" };
  refresh();
  return { ok: true };
}

export async function borrarItem(id: number): Promise<Resultado> {
  const userId = await usuarioId();
  if (!Number.isInteger(id)) return { ok: false, error: "Ítem inválido" };
  const res = await db
    .delete(registro)
    .where(and(eq(registro.id, id), eq(registro.userId, userId)))
    .returning({ id: registro.id });
  if (res.length === 0) return { ok: false, error: "No encontré ese ítem" };
  refresh();
  return { ok: true };
}

export async function marcarFavorito(id: number, favorito: boolean): Promise<Resultado> {
  const userId = await usuarioId();
  if (!Number.isInteger(id) || typeof favorito !== "boolean") return { ok: false, error: "Datos inválidos" };
  const res = await db
    .update(alimentoPropio)
    .set({ favorito })
    .where(and(eq(alimentoPropio.id, id), eq(alimentoPropio.userId, userId)))
    .returning({ id: alimentoPropio.id });
  return res.length ? { ok: true } : { ok: false, error: "No encontré ese alimento" };
}

const EditarAlimento = z.object({
  id: z.number().int(),
  nombre: z
    .string()
    .trim()
    .min(1, "Falta el nombre")
    .max(80, "El nombre es muy largo"),
  receta: z.boolean(),
});

/** Renombra un alimento propio o lo pasa a Mis recetas; lo ya registrado no cambia. */
export async function editarAlimento(
  datos: z.input<typeof EditarAlimento>,
): Promise<Resultado> {
  const userId = await usuarioId();
  const r = EditarAlimento.safeParse(datos);
  if (!r.success) return { ok: false, error: primerError(r.error) };
  const nombre = normalizarNombre(r.data.nombre);
  const [otro] = await db
    .select({ id: alimentoPropio.id })
    .from(alimentoPropio)
    .where(
      and(eq(alimentoPropio.userId, userId), eq(alimentoPropio.nombre, nombre)),
    );
  if (otro && otro.id !== r.data.id)
    return { ok: false, error: "Ya tenés un alimento con ese nombre" };
  const res = await db
    .update(alimentoPropio)
    .set({ nombre, receta: r.data.receta })
    .where(
      and(eq(alimentoPropio.id, r.data.id), eq(alimentoPropio.userId, userId)),
    )
    .returning({ id: alimentoPropio.id });
  return res.length
    ? { ok: true }
    : { ok: false, error: "No encontré ese alimento" };
}

export async function borrarAlimento(id: number): Promise<Resultado> {
  const userId = await usuarioId();
  if (!Number.isInteger(id)) return { ok: false, error: "Alimento inválido" };
  const res = await db
    .delete(alimentoPropio)
    .where(and(eq(alimentoPropio.id, id), eq(alimentoPropio.userId, userId)))
    .returning({ id: alimentoPropio.id });
  return res.length
    ? { ok: true }
    : { ok: false, error: "No encontré ese alimento" };
}
