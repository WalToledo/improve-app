import { readFile } from "node:fs/promises";
import path from "node:path";
import { parsearRespuesta } from "./parse";
import type { FoodAnalyzer } from "./types";

const dir = path.join(process.cwd(), "tests/fixtures/ai");

async function fixture(nombre: string) {
  return parsearRespuesta(JSON.parse(await readFile(path.join(dir, `${nombre}.json`), "utf8")));
}

// Textos especiales simulan errores ("no-comida", "cuota", "falla"); todo lo demás devuelve el fixture base.
export const mockAnalyzer: FoodAnalyzer = {
  analizarTexto: async (texto) => {
    const t = texto.trim();
    if (t === "cuota") return { ok: false, error: "cuota" };
    if (t === "falla") return { ok: false, error: "invalido" };
    return fixture(t === "no-comida" ? "vacio" : "texto");
  },
  // Con descripción simula una preparación casera dictada (un solo ítem).
  analizarFotos: ({ descripcion }) => fixture(descripcion ? "casero" : "imagen"),
  // 150 g de cada uno; un nombre con "ausente" simula algo que no se ve en la foto.
  estimarGramos: async ({ alimentos }) => ({
    ok: true,
    gramos: alimentos.map((a) => (a.nombre.includes("ausente") ? null : 150)),
  }),
  analizarEjercicio: async (texto) =>
    texto.trim() === "no-ejercicio"
      ? { ok: false, error: "no_es_comida" }
      : { ok: true, ejercicios: [{ actividad: "Correr", minutos: 120, met: 8 }] },
  transcribir: async () => ({ ok: true, texto: "budín casero de avena, huevo y frutos rojos" }),
};
