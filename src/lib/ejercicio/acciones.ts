"use server";

import { and, eq } from "drizzle-orm";
import { refresh } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { ejercicio } from "@/db/schema";
import { getSession } from "@/lib/auth";
import { fechaDelDia } from "@/lib/fecha";
import type { Resultado } from "@/lib/registro/acciones";

async function usuarioId() {
  const session = await getSession();
  if (!session) throw new Error("no autorizado");
  return session.user.id;
}

const minutos = z
  .number()
  .int()
  .min(1, "Los minutos tienen que ser más de 0")
  .max(1440);
const kcal = z.number().int().min(0).max(10000, "Revisá las kcal");

const Guardar = z.object({
  fecha: z.iso
    .date()
    .refine((f) => f <= fechaDelDia(), "La fecha no puede ser futura"),
  items: z
    .array(
      z.object({
        nombre: z.string().trim().min(1, "Falta el nombre").max(80),
        minutos,
        met: z.number().min(1).max(25).nullable(),
        kcal,
      }),
    )
    .min(1)
    .max(10),
});

const primerError = (e: z.ZodError) =>
  e.issues[0]?.message ?? "Datos inválidos";

export async function guardarEjercicios(
  datos: z.input<typeof Guardar>,
): Promise<Resultado> {
  const userId = await usuarioId();
  const r = Guardar.safeParse(datos);
  if (!r.success) return { ok: false, error: primerError(r.error) };
  await db
    .insert(ejercicio)
    .values(r.data.items.map((i) => ({ userId, fecha: r.data.fecha, ...i })));
  refresh();
  return { ok: true };
}

const Editar = z.object({ id: z.number().int(), minutos, kcal });

export async function editarEjercicio(
  datos: z.input<typeof Editar>,
): Promise<Resultado> {
  const userId = await usuarioId();
  const r = Editar.safeParse(datos);
  if (!r.success) return { ok: false, error: primerError(r.error) };
  const res = await db
    .update(ejercicio)
    .set({ minutos: r.data.minutos, kcal: r.data.kcal })
    .where(and(eq(ejercicio.id, r.data.id), eq(ejercicio.userId, userId)))
    .returning({ id: ejercicio.id });
  if (!res.length) return { ok: false, error: "No encontré ese ejercicio" };
  refresh();
  return { ok: true };
}

export async function borrarEjercicio(id: number): Promise<Resultado> {
  const userId = await usuarioId();
  if (!Number.isInteger(id)) return { ok: false, error: "Ejercicio inválido" };
  const res = await db
    .delete(ejercicio)
    .where(and(eq(ejercicio.id, id), eq(ejercicio.userId, userId)))
    .returning({ id: ejercicio.id });
  if (!res.length) return { ok: false, error: "No encontré ese ejercicio" };
  refresh();
  return { ok: true };
}
