"use server";

import { eq } from "drizzle-orm";
import { refresh } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { perfil, peso } from "@/db/schema";
import { getSession } from "@/lib/auth";
import { fechaDelDia } from "@/lib/fecha";

export type Estado = { error?: string; ok?: boolean };

// "78,5" → 78.5: en el celular el teclado decimal argentino usa coma.
const numero = z.preprocess((v) => (typeof v === "string" ? v.trim().replace(",", ".") : v), z.coerce.number());
const opcional = z.preprocess((v) => (v === "" || v == null ? null : v), numero.pipe(z.number().positive()).nullable());
const fecha = z.iso.date();

const PerfilSchema = z.object({
  sexo: z.enum(["hombre", "mujer"]),
  fechaNacimiento: fecha.refine((f) => f >= "1900-01-01" && f < fechaDelDia(), "Fecha de nacimiento inválida"),
  alturaCm: numero.pipe(z.number().int("La altura va en cm, sin decimales").min(100).max(250)),
  actividad: z.enum(["sedentario", "ligero", "moderado", "activo", "muy_activo"]),
  ritmoKgSemana: numero.pipe(z.union([z.literal(0.25), z.literal(0.5), z.literal(0.75)])),
});

const PesoSchema = z.object({
  kg: numero.pipe(z.number().min(30, "Peso fuera de rango").max(300, "Peso fuera de rango")),
  fecha: fecha.refine((f) => f <= fechaDelDia(), "La fecha no puede ser futura"),
});

const OverrideSchema = z.object({
  overrideKcal: opcional,
  overrideProteina: opcional,
  overrideCarbos: opcional,
  overrideGrasa: opcional,
});

async function usuarioId() {
  const session = await getSession();
  if (!session) throw new Error("no autorizado");
  return session.user.id;
}

const primerError = (e: z.ZodError) => e.issues[0]?.message ?? "Datos inválidos";

export async function guardarPerfil(_: Estado, form: FormData): Promise<Estado> {
  const userId = await usuarioId();
  const r = PerfilSchema.safeParse(Object.fromEntries(form));
  if (!r.success) return { error: primerError(r.error) };
  await db.insert(perfil).values({ userId, ...r.data }).onConflictDoUpdate({ target: perfil.userId, set: r.data });
  refresh();
  return { ok: true };
}

export async function guardarPeso(_: Estado, form: FormData): Promise<Estado> {
  const userId = await usuarioId();
  const r = PesoSchema.safeParse(Object.fromEntries(form));
  if (!r.success) return { error: primerError(r.error) };
  // Mismo día = reemplaza (único userId + fecha).
  await db
    .insert(peso)
    .values({ userId, ...r.data })
    .onConflictDoUpdate({ target: [peso.userId, peso.fecha], set: { kg: r.data.kg } });
  refresh();
  return { ok: true };
}

export async function guardarOverride(_: Estado, form: FormData): Promise<Estado> {
  const userId = await usuarioId();
  const limpiar = form.get("accion") === "limpiar";
  const r = OverrideSchema.safeParse(limpiar ? {} : Object.fromEntries(form));
  if (!r.success) return { error: "Los valores tienen que ser números mayores a 0" };
  const res = await db.update(perfil).set(r.data).where(eq(perfil.userId, userId)).returning({ userId: perfil.userId });
  if (res.length === 0) return { error: "Primero guardá tus datos" };
  refresh();
  return { ok: true };
}
