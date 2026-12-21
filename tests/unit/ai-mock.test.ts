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
    const r = await mockAnalyzer.analizarImagen({ data: Buffer.from(""), mimeType: "image/jpeg" });
    expect(r.ok && r.items[0].nombre).toBe("Empanada de carne");
  });
});

describe("parsearRespuesta", () => {
  it("rechaza JSON con forma inválida", () => {
    expect(parsearRespuesta({ items: [{ nombre: "x", gramos: -1 }] })).toEqual({ ok: false, error: "invalido" });
  });
});
