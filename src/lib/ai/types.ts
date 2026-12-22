import { z } from "zod";

export const ItemPropuesto = z.object({
  nombre: z.string().min(1),
  gramos: z.number().positive(),
  kcal100: z.number().nonnegative(),
  proteina100: z.number().nonnegative(),
  carbos100: z.number().nonnegative(),
  grasa100: z.number().nonnegative(),
});
export type ItemPropuesto = z.infer<typeof ItemPropuesto>;

export const RespuestaIA = z.object({ items: z.array(ItemPropuesto) });

export const PropuestaEjercicio = z.object({
  actividad: z.string().min(1),
  minutos: z.number().positive(),
  met: z.number().min(1).max(25),
});
export type PropuestaEjercicio = z.infer<typeof PropuestaEjercicio>;
export const RespuestaEjercicio = z.object({ ejercicios: z.array(PropuestaEjercicio) });
export type ResultadoEjercicio = { ok: true; ejercicios: PropuestaEjercicio[] } | { ok: false; error: ErrorAnalisis };

/** Gramos que se ven en la foto de cada alimento pedido, en el mismo orden; 0 = no aparece. */
export const RespuestaPorciones = z.object({
  porciones: z.array(z.object({ alimento: z.string(), gramos: z.number().nonnegative() })),
});
export type AlimentoConocido = { nombre: string; kcal100: number };
export type ResultadoPorciones = { ok: true; gramos: (number | null)[] } | { ok: false; error: ErrorAnalisis };

export type ErrorAnalisis = "no_es_comida" | "cuota" | "invalido" | "red";

export type ResultadoAnalisis =
  | { ok: true; items: ItemPropuesto[] }
  | { ok: false; error: ErrorAnalisis };

export type ResultadoTranscripcion = { ok: true; texto: string } | { ok: false; error: ErrorAnalisis };

export type Archivo = { data: Buffer; mimeType: string };

export interface FoodAnalyzer {
  analizarTexto(texto: string): Promise<ResultadoAnalisis>;
  /** Una o más fotos de la misma comida, con una descripción opcional (ingredientes, receta). */
  analizarFotos(fotos: { imagenes: Archivo[]; descripcion?: string }): Promise<ResultadoAnalisis>;
  /** Alimentos ya conocidos + fotos del plato → solo los gramos de cada uno (null = no aparece). */
  estimarGramos(pedido: { imagenes: Archivo[]; alimentos: AlimentoConocido[] }): Promise<ResultadoPorciones>;
  /** "2 horas corriendo" → actividad, minutos y MET (las kcal las calcula el código). */
  analizarEjercicio(texto: string): Promise<ResultadoEjercicio>;
  /** Audio → texto en español, tal cual lo dijo. */
  transcribir(audio: Archivo): Promise<ResultadoTranscripcion>;
}
