import type { ErrorAnalisis, ResultadoAnalisis } from "@/lib/ai/types";

const STATUS: Record<ErrorAnalisis, number> = { no_es_comida: 422, cuota: 429, invalido: 502, red: 502 };

/** Resultado del analizador → respuesta HTTP, igual para texto y foto. */
export function responder(r: ResultadoAnalisis) {
  if (!r.ok) return Response.json({ error: r.error }, { status: STATUS[r.error] });
  return Response.json({ items: r.items });
}
