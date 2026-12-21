import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import { pedirConReintento } from "./parse";
import { RespuestaIA, type FoodAnalyzer, type ResultadoAnalisis } from "./types";

// Modelos del free tier: si el principal falla (caído, sin cuota, retirado), se prueba el de respaldo.
const MODELOS = [
  process.env.GEMINI_MODEL ?? "gemini-3.5-flash-lite",
  process.env.GEMINI_MODEL_FALLBACK ?? "gemini-3.1-flash-lite",
];
const TIMEOUT_MS = 20_000;

const PROMPT = `Sos un nutricionista que estima porciones de comida argentina.
Identificá cada alimento y estimá su porción en gramos y sus valores por cada 100 g (kcal, proteína, carbohidratos, grasa).
Usá nombres en español rioplatense, cortos. Si no hay comida, devolvé items vacío.`;

const PROMPT_TEXTO = `${PROMPT}
Te paso lo que comí, escrito en lenguaje natural.
- Separalo en alimentos individuales ("milanesa con puré" son dos ítems).
- Convertí unidades caseras a gramos estimados: "1 empanada", "un plato", "una taza", "una coca chica", "un puñado".
- Si dice los gramos de un alimento, usalos tal cual para ese alimento ("200 g de milanesa con puré" = 200 g de milanesa, y el puré lo estimás aparte).
- Los valores por 100 g son del alimento tal como se come (cocido, frito, con su preparación).
- Si el texto no describe comida o bebida, devolvé items vacío.`;

const PROMPT_FOTO = `${PROMPT}
Te paso una foto de lo que voy a comer.
- Separá cada alimento que se ve en un ítem ("milanesa con puré" son dos ítems).
- Estimá los gramos de lo que se ve, usando referencias de tamaño: el plato, los cubiertos, la mano, el vaso.
- Los valores por 100 g son del alimento tal como se ve (cocido, frito, con su preparación).
- Si la foto no muestra comida o bebida, devolvé items vacío.`;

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

function generarCon(modelo: string, contents: unknown): Promise<ResultadoAnalisis> {
  return pedirConReintento(async () => {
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
      return res.text;
    } catch (e) {
      console.error(`gemini ${modelo} falló`, (e as { status?: number }).status);
      throw e;
    }
  });
}

export const geminiAnalyzer: FoodAnalyzer = {
  analizarTexto: (texto) => generar([{ text: PROMPT_TEXTO }, { text: texto }]),
  analizarImagen: ({ data, mimeType }) =>
    generar([{ text: PROMPT_FOTO }, { inlineData: { data: data.toString("base64"), mimeType } }]),
};
