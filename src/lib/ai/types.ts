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

export interface FoodAnalyzer {
  analizarTexto(texto: string): Promise<ResultadoAnalisis>;
  analizarImagen(imagen: { data: Buffer; mimeType: string }): Promise<ResultadoAnalisis>;
}
