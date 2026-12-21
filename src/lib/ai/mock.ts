import { readFile } from "node:fs/promises";
import path from "node:path";
import { parsearRespuesta } from "./parse";
import type { FoodAnalyzer } from "./types";

const dir = path.join(process.cwd(), "tests/fixtures/ai");

async function fixture(nombre: string) {
  return parsearRespuesta(JSON.parse(await readFile(path.join(dir, `${nombre}.json`), "utf8")));
}

// Texto "no-comida" simula una entrada no reconocida; todo lo demás devuelve el fixture base.
export const mockAnalyzer: FoodAnalyzer = {
  analizarTexto: (texto) => fixture(texto.trim() === "no-comida" ? "vacio" : "texto"),
  analizarImagen: () => fixture("imagen"),
};
