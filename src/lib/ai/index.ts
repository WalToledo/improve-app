import "server-only";
import type { FoodAnalyzer } from "./types";

export async function getAnalyzer(): Promise<FoodAnalyzer> {
  if (process.env.AI_PROVIDER === "mock") return (await import("./mock")).mockAnalyzer;
  return (await import("./gemini")).geminiAnalyzer;
}

export type { FoodAnalyzer, ItemPropuesto, ResultadoAnalisis } from "./types";
