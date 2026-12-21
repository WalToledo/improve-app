import type { ItemPropuesto } from "@/lib/ai/types";

export type ItemOff = ItemPropuesto & { incompleto: boolean };

type ProductoOff = {
  product_name?: string;
  product_name_es?: string;
  brands?: string[] | string;
  serving_quantity?: number | string;
  nutriments?: Record<string, number | string | undefined>;
};

const num = (v: unknown) => (v === "" || v == null ? NaN : Number(v));
const redondear = (n: number) => Math.round(n * 10) / 10;

/** "xx:la-serenisima" → "la serenisima". */
const limpiarMarca = (m: string) => m.replace(/^[a-z]{2}:/, "").replace(/-/g, " ").trim();

/** Producto de Open Food Facts → ítem por 100 g. `null` si no tiene nombre o energía. */
export function mapearProducto(p: ProductoOff): ItemOff | null {
  const n = p.nutriments ?? {};
  const kcal = Number.isFinite(num(n["energy-kcal_100g"])) ? num(n["energy-kcal_100g"]) : num(n["energy_100g"]) / 4.184;
  const base = (p.product_name_es || p.product_name || "").trim();
  if (!base || !Number.isFinite(kcal) || kcal < 0) return null;

  const marcas = Array.isArray(p.brands) ? p.brands : (p.brands ?? "").split(",");
  const marca = marcas.map(limpiarMarca).find(Boolean);
  const nombre = marca && !base.toLowerCase().includes(marca.toLowerCase()) ? `${base} (${marca})` : base;

  const macros = [n.proteins_100g, n.carbohydrates_100g, n.fat_100g].map(num);
  const [proteina100, carbos100, grasa100] = macros.map((m) => (Number.isFinite(m) && m >= 0 ? redondear(m) : 0));
  const porcion = num(p.serving_quantity);
  return {
    nombre,
    gramos: Number.isFinite(porcion) && porcion > 0 ? porcion : 100,
    kcal100: redondear(kcal),
    proteina100,
    carbos100,
    grasa100,
    incompleto: macros.some((m) => !Number.isFinite(m) || m < 0),
  };
}

const URL_BUSQUEDA = process.env.OFF_SEARCH_URL ?? "https://search.openfoodfacts.org/search";
// OFF pide un User-Agent que identifique la app en clientes automáticos; genérico, sin datos personales.
const USER_AGENT = "improve-app/0.1 (app personal de registro de comidas)";

/** Busca en Open Food Facts (productos vendidos en Argentina). Si falla o tarda, `disponible: false`. */
export async function buscarOff(q: string): Promise<{ items: ItemOff[]; disponible: boolean }> {
  const url = new URL(URL_BUSQUEDA);
  // Las comillas sueltas romperían la sintaxis Lucene del buscador.
  url.searchParams.set("q", `${q.replace(/["\\:]/g, " ")} countries:"en:argentina"`);
  url.searchParams.set("langs", "es");
  url.searchParams.set("page_size", "30");
  url.searchParams.set("fields", "product_name,product_name_es,brands,nutriments,serving_quantity");
  try {
    const res = await fetch(url, { headers: { "user-agent": USER_AGENT }, signal: AbortSignal.timeout(5000) });
    if (!res.ok) throw new Error(`OFF ${res.status}`);
    const json = (await res.json()) as { hits?: ProductoOff[] };
    const items = (json.hits ?? []).map(mapearProducto).filter((i) => i !== null);
    return { items: items.slice(0, 20), disponible: true };
  } catch (e) {
    console.error("open food facts falló", (e as Error).message);
    return { items: [], disponible: false };
  }
}
