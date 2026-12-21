import { describe, expect, it } from "vitest";
import { mapearProducto } from "@/lib/off";

const completo = {
  product_name: "Dulce de leche",
  brands: ["xx:la-serenisima"],
  serving_quantity: 20,
  nutriments: { "energy-kcal_100g": 310, proteins_100g: 7.5, carbohydrates_100g: 55, fat_100g: 7.5 },
};

describe("mapearProducto", () => {
  it("producto completo: nombre + marca, valores por 100 g y porción", () => {
    expect(mapearProducto(completo)).toEqual({
      nombre: "Dulce de leche (la serenisima)",
      gramos: 20,
      kcal100: 310,
      proteina100: 7.5,
      carbos100: 55,
      grasa100: 7.5,
      incompleto: false,
    });
  });
  it("sin porción usa 100 g y no repite la marca si ya está en el nombre", () => {
    const r = mapearProducto({ ...completo, product_name: "Oreo", brands: "Oreo, Mondelez", serving_quantity: undefined });
    expect(r).toMatchObject({ nombre: "Oreo", gramos: 100 });
  });
  it("solo kJ: convierte a kcal", () => {
    const r = mapearProducto({ ...completo, nutriments: { ...completo.nutriments, "energy-kcal_100g": undefined, energy_100g: 1297 } });
    expect(r?.kcal100).toBe(310);
  });
  it("sin energía o sin nombre: se descarta", () => {
    expect(mapearProducto({ ...completo, nutriments: { proteins_100g: 7 } })).toBeNull();
    expect(mapearProducto({ ...completo, product_name: " " })).toBeNull();
  });
  it("macro faltante → 0 y marcado como incompleto", () => {
    const r = mapearProducto({ ...completo, nutriments: { "energy-kcal_100g": 62, carbohydrates_100g: 11 } });
    expect(r).toMatchObject({ proteina100: 0, carbos100: 11, grasa100: 0, incompleto: true });
  });
  it("prefiere el nombre en español", () => {
    expect(mapearProducto({ ...completo, product_name: "Milk caramel", product_name_es: "Dulce de leche" })?.nombre).toMatch(/^Dulce de leche/);
  });
});
