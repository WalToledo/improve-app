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
  /** Audio → texto en español, tal cual lo dijo. */
  transcribir(audio: Archivo): Promise<ResultadoTranscripcion>;
}
