import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import { errorDeApi, pedirConReintento } from "./parse";
import {
  RespuestaPorciones,
  type AlimentoConocido,
  type ResultadoPorciones,
  RespuestaEjercicio,
  RespuestaIA,
  type Archivo,
  type ResultadoEjercicio,
  type FoodAnalyzer,
  type ResultadoAnalisis,
  type ResultadoTranscripcion,
} from "./types";

// Modelos del free tier: si el principal falla (caído, sin cuota, retirado), se prueba el de respaldo.
const MODELOS = [
  process.env.GEMINI_MODEL ?? "gemini-3.5-flash-lite",
  process.env.GEMINI_MODEL_FALLBACK ?? "gemini-3.1-flash-lite",
];
const TIMEOUT_MS = 20_000;

const PROMPT = `Sos un nutricionista que estima porciones de comida argentina.
Identificá cada alimento y estimá su porción en gramos y sus valores por cada 100 g (kcal, proteína, carbohidratos, grasa).
Usá nombres en español rioplatense, cortos. Si no hay comida, devolvé items vacío.
- Una preparación cuyos ingredientes van mezclados o cocinados juntos (budín, torta, tarta, guiso, licuado, ensalada mixta, sándwich) es UN solo ítem, con los valores por 100 g de esa preparación. Ej: "budín de avena con huevo y frutos rojos" es un ítem, no huevo + avena + frutos rojos.
- Alimentos que se comen por separado (huevos revueltos, una tostada, un café con leche) van cada uno en su ítem.
- Si nombra los ingredientes de una preparación casera, usalos para calcular los valores por 100 g de la preparación; no los listes como ítems aparte.`;

const PROMPT_TEXTO = `${PROMPT}
Te paso lo que comí, escrito en lenguaje natural.
- Separalo en alimentos individuales ("milanesa con puré" son dos ítems).
- Convertí unidades caseras a gramos estimados: "1 empanada", "un plato", "una taza", "una coca chica", "un puñado".
- Si dice los gramos de un alimento, usalos tal cual para ese alimento ("200 g de milanesa con puré" = 200 g de milanesa, y el puré lo estimás aparte).
- Los valores por 100 g son del alimento tal como se come (cocido, frito, con su preparación).
- Si el texto no describe comida o bebida, devolvé items vacío.`;

const PROMPT_FOTO = `${PROMPT}
Te paso una o más fotos de lo que voy a comer y, a veces, una descripción mía.
- Todas las fotos son de la misma comida: pueden mostrar cosas distintas (el plato y la taza) o lo mismo desde otro ángulo. No cuentes dos veces lo que aparece en más de una foto.
- Separá en ítems los alimentos que se ven separados ("milanesa con puré" son dos ítems).
- Si hay descripción, manda para saber qué es y qué lleva (casero, ingredientes, sin azúcar); la foto, para estimar cuánto hay.
- Estimá los gramos de lo que se ve, usando referencias de tamaño: el plato, los cubiertos, la mano, el vaso.
- Los valores por 100 g son del alimento tal como se ve (cocido, frito, con su preparación).
- Si ni las fotos ni la descripción muestran comida o bebida, devolvé items vacío.`;

const PROMPT_VOZ = `Transcribí este audio en español rioplatense, tal cual lo dice, sin agregar nada.
Es alguien de Argentina contando qué comió o qué tiene una comida: usá las palabras de acá (budín, bizcochuelo, medialuna, factura, milanesa, tarta), no traduzcas ni cambies por sinónimos. Devolvé solo el texto transcripto; si no se entiende nada, devolvé vacío.`;

const PROMPT_EJERCICIO = `Sos un profesional de educación física. Te paso el ejercicio que hice, en lenguaje natural.
Para cada actividad devolvé: actividad (nombre corto en español rioplatense, ej: "Correr", "Fútbol", "Bici"), minutos y met.
- El MET sale del Compendio de Actividad Física (Ainsworth), según la intensidad que se entienda ("tranqui", "fuerte", ritmo o velocidad). Si no dice intensidad, usá la moderada.
- Los deportes son recreativos salvo que diga "competitivo", "torneo" u "oficial". Fútbol 5 con amigos es recreativo. Referencias del Compendio: fútbol recreativo 7, fútbol competitivo 10; pádel 6; tenis 7; básquet recreativo 6.5.
- Convertí la duración a minutos ("2 horas" = 120, "media hora" = 30). Si no dice duración, estimá una típica (un partido de fútbol 5 o de pádel: 60 minutos).
- Si son varias actividades, una entrada por cada una.
- Si el texto no describe actividad física, devolvé ejercicios vacío.`;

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

function generarCon(
  modelo: string,
  contents: unknown,
): Promise<ResultadoAnalisis> {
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
      console.error(
        `gemini ${modelo} falló`,
        (e as { status?: number }).status,
      );
      throw e;
    }
  });
}

const parte = ({ data, mimeType }: Archivo) => ({
  inlineData: { data: data.toString("base64"), mimeType },
});

async function transcribir(audio: Archivo): Promise<ResultadoTranscripcion> {
  let error: ResultadoTranscripcion = { ok: false, error: "red" };
  for (const modelo of MODELOS) {
    try {
      const res = await ai.models.generateContent({
        model: modelo,
        contents: [{ text: PROMPT_VOZ }, parte(audio)],
        config: { httpOptions: { timeout: TIMEOUT_MS } },
      });
      const texto = res.text?.trim() ?? "";
      return texto
        ? { ok: true, texto: texto.slice(0, 500) }
        : { ok: false, error: "no_es_comida" };
    } catch (e) {
      console.error(
        `gemini ${modelo} transcripción falló`,
        (e as { status?: number }).status,
      );
      error = { ok: false, error: errorDeApi(e) };
    }
  }
  return error;
}

const schemaEjercicio = z.toJSONSchema(RespuestaEjercicio);
const schemaPorciones = z.toJSONSchema(RespuestaPorciones);

const PROMPT_PORCIONES = `Sos un nutricionista que estima porciones de comida argentina mirando fotos.
Te paso una o más fotos del mismo plato y la lista de alimentos que hay en él (ya sé qué son y sus calorías).
Tu única tarea es estimar cuántos GRAMOS de cada alimento de la lista se ven, en el mismo orden de la lista.
- Usá referencias de tamaño (plato de 26 cm, cubiertos, mano, vaso) para calcular el volumen.
- Para pastas, arroz y legumbres estimá el peso cocido, tal como está servido.
- Si un alimento de la lista no aparece en la foto, poné gramos 0.
- No agregues alimentos que no estén en la lista. Varias fotos son el mismo plato: no sumes dos veces lo mismo.`;

async function estimarGramos({
  imagenes,
  alimentos,
}: {
  imagenes: Archivo[];
  alimentos: AlimentoConocido[];
}): Promise<ResultadoPorciones> {
  const lista = alimentos.map((a, i) => `${i + 1}. ${a.nombre} (${Math.round(a.kcal100)} kcal cada 100 g)`).join("\n");
  let error: ResultadoPorciones = { ok: false, error: "red" };
  for (const modelo of MODELOS) {
    for (let intento = 0; intento < 2; intento++) {
      try {
        const res = await ai.models.generateContent({
          model: modelo,
          contents: [{ text: PROMPT_PORCIONES }, ...imagenes.map(parte), { text: `Alimentos:\n${lista}` }],
          config: {
            responseMimeType: "application/json",
            responseJsonSchema: schemaPorciones,
            httpOptions: { timeout: TIMEOUT_MS },
          },
        });
        const r = RespuestaPorciones.safeParse(JSON.parse(res.text ?? ""));
        if (!r.success || r.data.porciones.length !== alimentos.length) {
          error = { ok: false, error: "invalido" };
          continue; // respuesta mala: un reintento con el mismo modelo
        }
        const gramos = r.data.porciones.map((p) => (p.gramos > 0 ? Math.round(p.gramos) : null));
        return gramos.some((g) => g != null) ? { ok: true, gramos } : { ok: false, error: "no_es_comida" };
      } catch (e) {
        if (e instanceof SyntaxError) {
          error = { ok: false, error: "invalido" };
          continue;
        }
        console.error(`gemini ${modelo} porciones falló`, (e as { status?: number }).status);
        error = { ok: false, error: errorDeApi(e) };
        break; // error de API: probar el modelo de respaldo
      }
    }
    if (error.ok === false && error.error === "invalido") return error;
  }
  return error;
}

async function analizarEjercicio(texto: string): Promise<ResultadoEjercicio> {
  let error: ResultadoEjercicio = { ok: false, error: "red" };
  for (const modelo of MODELOS) {
    for (let intento = 0; intento < 2; intento++) {
      try {
        const res = await ai.models.generateContent({
          model: modelo,
          contents: [{ text: PROMPT_EJERCICIO }, { text: texto }],
          config: {
            responseMimeType: "application/json",
            responseJsonSchema: schemaEjercicio,
            httpOptions: { timeout: TIMEOUT_MS },
          },
        });
        const r = RespuestaEjercicio.safeParse(JSON.parse(res.text ?? ""));
        if (!r.success) {
          error = { ok: false, error: "invalido" };
          continue; // respuesta mala: un reintento con el mismo modelo
        }
        return r.data.ejercicios.length
          ? { ok: true, ejercicios: r.data.ejercicios }
          : { ok: false, error: "no_es_comida" };
      } catch (e) {
        if (e instanceof SyntaxError) {
          error = { ok: false, error: "invalido" };
          continue;
        }
        console.error(
          `gemini ${modelo} ejercicio falló`,
          (e as { status?: number }).status,
        );
        error = { ok: false, error: errorDeApi(e) };
        break; // error de API: probar el modelo de respaldo
      }
    }
    if (error.ok === false && error.error === "invalido") return error;
  }
  return error;
}

export const geminiAnalyzer: FoodAnalyzer = {
  analizarTexto: (texto) => generar([{ text: PROMPT_TEXTO }, { text: texto }]),
  analizarFotos: ({ imagenes, descripcion }) =>
    generar([
      { text: PROMPT_FOTO },
      ...imagenes.map(parte),
      ...(descripcion ? [{ text: `Descripción: ${descripcion}` }] : []),
    ]),
  transcribir,
  analizarEjercicio,
  estimarGramos,
};
