import { RespuestaIA, type ResultadoAnalisis } from "./types";

/** Valida la respuesta cruda de la IA. Lista vacía = no se reconoció comida. */
export function parsearRespuesta(raw: unknown): ResultadoAnalisis {
  const r = RespuestaIA.safeParse(raw);
  if (!r.success) return { ok: false, error: "invalido" };
  if (r.data.items.length === 0) return { ok: false, error: "no_es_comida" };
  return { ok: true, items: r.data.items };
}
