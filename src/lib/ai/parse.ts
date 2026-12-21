import { RespuestaIA, type ErrorAnalisis, type ResultadoAnalisis } from "./types";

/** Valida la respuesta cruda de la IA. Lista vacía = no se reconoció comida. */
export function parsearRespuesta(raw: unknown): ResultadoAnalisis {
  const r = RespuestaIA.safeParse(raw);
  if (!r.success) return { ok: false, error: "invalido" };
  if (r.data.items.length === 0) return { ok: false, error: "no_es_comida" };
  return { ok: true, items: r.data.items };
}

/** Error de la API de la IA → error de la app. 429 / RESOURCE_EXHAUSTED es cuota agotada. */
export function errorDeApi(e: unknown): ErrorAnalisis {
  const { status, message } = (e ?? {}) as { status?: number; message?: string };
  return status === 429 || /RESOURCE_EXHAUSTED|quota/i.test(message ?? "") ? "cuota" : "red";
}

/** Pide el texto JSON a la IA y lo valida; si no valida, reintenta una vez. Los errores de API no se reintentan. */
export async function pedirConReintento(pedir: () => Promise<string | undefined>): Promise<ResultadoAnalisis> {
  for (let intento = 0; intento < 2; intento++) {
    let texto: string | undefined;
    try {
      texto = await pedir();
    } catch (e) {
      return { ok: false, error: errorDeApi(e) };
    }
    let json: unknown;
    try {
      json = JSON.parse(texto ?? "");
    } catch {
      continue;
    }
    const r = parsearRespuesta(json);
    if (r.ok || r.error !== "invalido") return r;
  }
  return { ok: false, error: "invalido" };
}
