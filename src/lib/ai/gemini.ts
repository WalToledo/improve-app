import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import { parsearRespuesta } from "./parse";
import { RespuestaIA, type FoodAnalyzer, type ResultadoAnalisis } from "./types";

// Modelos del free tier: si el principal falla (caído, sin cuota, retirado), se prueba el de respaldo.
const MODELOS = [
  process.env.GEMINI_MODEL ?? "gemini-3.5-flash-lite",
  process.env.GEMINI_MODEL_FALLBACK ?? "gemini-3.1-flash-lite",
];
const TIMEOUT_MS = 20_000;

const PROMPT = `Sos un nutricionista. Identificá cada alimento y estimá su porción en gramos
y sus valores por cada 100 g (kcal, proteína, carbohidratos, grasa).
Usá nombres en español rioplatense. Si no hay comida, devolvé items vacío.`;

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
const schema = z.toJSONSchema(RespuestaIA);

async function generar(contents: unknown): Promise<ResultadoAnalisis> {
  for (const modelo of MODELOS) {
    const r = await generarCon(modelo, contents);
    // Errores de la API (red, cuota, modelo retirado) pasan al respaldo; una respuesta mala no.
    if (r.ok || (r.error !== "red" && r.error !== "cuota")) return r;
    if (modelo === MODELOS.at(-1)) return r;
  }
  return { ok: false, error: "red" };
}

async function generarCon(modelo: string, contents: unknown): Promise<ResultadoAnalisis> {
  // Un reintento si la respuesta no valida (spec 005).
  for (let intento = 0; intento < 2; intento++) {
    let texto: string | undefined;
    try {
      const res = await ai.models.generateContent({
        model: modelo,
        contents: contents as never,
        config: {
          responseMimeType: "application/json",
          responseJsonSchema: schema,
          httpOptions: { timeout: TIMEOUT_MS },
        },
      });
      texto = res.text;
    } catch (e) {
      const status = (e as { status?: number }).status;
      console.error(`gemini ${modelo} falló`, status);
      return { ok: false, error: status === 429 ? "cuota" : "red" };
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

export const geminiAnalyzer: FoodAnalyzer = {
  analizarTexto: (texto) => generar([{ text: PROMPT }, { text: texto }]),
  analizarImagen: ({ data, mimeType }) =>
    generar([{ text: PROMPT }, { inlineData: { data: data.toString("base64"), mimeType } }]),
};
