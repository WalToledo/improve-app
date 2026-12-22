import { describe, expect, it } from "vitest";
import { kcalEjercicio, metaConEjercicio } from "@/lib/ejercicio/calculo";

describe("kcalEjercicio", () => {
  it("netas: (MET − 1) × kg × horas", () => {
    expect(kcalEjercicio(8, 95.5, 120)).toBe(1337);
    expect(kcalEjercicio(7, 70, 30)).toBe(210);
  });
});

describe("metaConEjercicio", () => {
  it("suma la mitad a las kcal y todo a carbohidratos", () => {
    const m = metaConEjercicio({ kcal: 2440, proteina: 172, carbos: 285, grasa: 68 }, 1150);
    expect(m).toMatchObject({ kcal: 3015, carbos: 429, proteina: 172, grasa: 68, extra: 575 });
  });
  it("sin ejercicio no cambia nada", () => {
    expect(metaConEjercicio({ kcal: 2000, carbos: 200 }, 0)).toMatchObject({ kcal: 2000, carbos: 200, extra: 0 });
  });
});
