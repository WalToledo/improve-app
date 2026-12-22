import { describe, expect, it } from "vitest";
import { mockAnalyzer } from "@/lib/ai/mock";
import { parsearRespuesta } from "@/lib/ai/parse";

describe("mockAnalyzer", () => {
  it("devuelve los ítems del fixture de texto", async () => {
    const r = await mockAnalyzer.analizarTexto("milanesa con puré");
    expect(r).toMatchObject({ ok: true, items: [{ nombre: "Milanesa de carne", gramos: 200 }, {}] });
  });
  it("devuelve no_es_comida para el fixture vacío", async () => {
    expect(await mockAnalyzer.analizarTexto("no-comida")).toEqual({ ok: false, error: "no_es_comida" });
  });
  it("devuelve el fixture de imagen", async () => {
    const imagenes = [{ data: Buffer.from(""), mimeType: "image/jpeg" }];
    const r = await mockAnalyzer.analizarFotos({ imagenes });
    expect(r.ok && r.items[0].nombre).toBe("Empanada de carne");
    const casero = await mockAnalyzer.analizarFotos({ imagenes, descripcion: "budín" });
    expect(casero.ok && casero.items).toHaveLength(1);
  });
});

describe("parsearRespuesta", () => {
  it("rechaza JSON con forma inválida", () => {
    expect(parsearRespuesta({ items: [{ nombre: "x", gramos: -1 }] })).toEqual({ ok: false, error: "invalido" });
  });
});
