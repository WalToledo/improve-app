import { describe, expect, it, vi } from "vitest";
import { errorDeApi, parsearRespuesta, pedirConReintento } from "@/lib/ai/parse";

const valido = JSON.stringify({ items: [{ nombre: "Empanada", gramos: 80, kcal100: 300, proteina100: 10, carbos100: 30, grasa100: 15 }] });

describe("parsearRespuesta", () => {
  it("acepta una respuesta válida", () => {
    expect(parsearRespuesta(JSON.parse(valido))).toMatchObject({ ok: true, items: [{ nombre: "Empanada" }] });
  });
  it.each([
    ["campos faltantes", { items: [{ nombre: "x", gramos: 10 }] }],
    ["negativos", { items: [{ nombre: "x", gramos: 10, kcal100: -1, proteina100: 0, carbos100: 0, grasa100: 0 }] }],
    ["gramos en cero", { items: [{ nombre: "x", gramos: 0, kcal100: 1, proteina100: 0, carbos100: 0, grasa100: 0 }] }],
    ["sin items", {}],
  ])("rechaza %s como invalido", (_, raw) => {
    expect(parsearRespuesta(raw)).toEqual({ ok: false, error: "invalido" });
  });
  it("lista vacía es no_es_comida", () => {
    expect(parsearRespuesta({ items: [] })).toEqual({ ok: false, error: "no_es_comida" });
  });
});

describe("pedirConReintento", () => {
  it("reintenta una vez si la respuesta viene mal formada", async () => {
    const pedir = vi.fn().mockResolvedValueOnce("{roto").mockResolvedValueOnce(valido);
    expect(await pedirConReintento(pedir)).toMatchObject({ ok: true });
    expect(pedir).toHaveBeenCalledTimes(2);
  });
  it("reintenta si el JSON no valida y después da invalido", async () => {
    const pedir = vi.fn().mockResolvedValue(JSON.stringify({ items: [{ nombre: "x" }] }));
    expect(await pedirConReintento(pedir)).toEqual({ ok: false, error: "invalido" });
    expect(pedir).toHaveBeenCalledTimes(2);
  });
  it("no reintenta una lista vacía", async () => {
    const pedir = vi.fn().mockResolvedValue('{"items":[]}');
    expect(await pedirConReintento(pedir)).toEqual({ ok: false, error: "no_es_comida" });
    expect(pedir).toHaveBeenCalledTimes(1);
  });
  it("cuota agotada no se reintenta", async () => {
    const pedir = vi.fn().mockRejectedValue(Object.assign(new Error("RESOURCE_EXHAUSTED"), { status: 429 }));
    expect(await pedirConReintento(pedir)).toEqual({ ok: false, error: "cuota" });
    expect(pedir).toHaveBeenCalledTimes(1);
  });
});

describe("errorDeApi", () => {
  it("mapea 429 y RESOURCE_EXHAUSTED a cuota, el resto a red", () => {
    expect(errorDeApi({ status: 429 })).toBe("cuota");
    expect(errorDeApi(new Error("got status: RESOURCE_EXHAUSTED"))).toBe("cuota");
    expect(errorDeApi({ status: 503 })).toBe("red");
    expect(errorDeApi(new TypeError("fetch failed"))).toBe("red");
  });
});
