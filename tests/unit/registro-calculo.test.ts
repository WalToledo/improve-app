import { describe, expect, it } from "vitest";
import { horaDelDia, inicioSemana, sumarDias } from "@/lib/fecha";
import { comidaSugerida, macrosItem, normalizarNombre, totalesDia } from "@/lib/registro/calculo";

const arroz = { gramos: 150, kcal100: 130, proteina100: 2.7, carbos100: 28, grasa100: 0.3 };
const pollo = { gramos: 200, kcal100: 165, proteina100: 31, carbos100: 0, grasa100: 3.6 };

describe("macrosItem / totalesDia", () => {
  it("escala los valores por 100 g a los gramos del ítem", () => {
    const m = macrosItem(arroz);
    expect(m.kcal).toBeCloseTo(195);
    expect(m.proteina).toBeCloseTo(4.05);
    expect(m.carbos).toBeCloseTo(42);
    expect(m.grasa).toBeCloseTo(0.45);
  });
  it("suma todos los ítems y da cero sin ítems", () => {
    const t = totalesDia([arroz, pollo]);
    expect(t.kcal).toBeCloseTo(525);
    expect(t.proteina).toBeCloseTo(66.05);
    expect(totalesDia([])).toEqual({ kcal: 0, proteina: 0, carbos: 0, grasa: 0 });
  });
});

describe("comidaSugerida", () => {
  it.each([
    [0, "desayuno"],
    [10, "desayuno"],
    [11, "almuerzo"],
    [14, "almuerzo"],
    [15, "merienda"],
    [17, "merienda"],
    [18, "cena"],
    [21, "cena"],
    [22, "snack"],
    [23, "snack"],
  ] as const)("a las %i → %s", (hora, comida) => {
    expect(comidaSugerida(hora)).toBe(comida);
  });
  it("usa la hora argentina, no la UTC", () => {
    expect(horaDelDia(new Date("2026-03-10T13:30:00Z"))).toBe(10); // 10:30 en AR → desayuno
    expect(horaDelDia(new Date("2026-03-10T03:00:00Z"))).toBe(0);
  });
});

describe("normalizarNombre", () => {
  it("pasa a minúsculas y colapsa espacios", () => {
    expect(normalizarNombre("  Pan   Lactal ")).toBe("pan lactal");
    expect(normalizarNombre("ÑOQUIS")).toBe("ñoquis");
  });
});

describe("sumarDias", () => {
  it("cruza meses y años", () => {
    expect(sumarDias("2026-03-01", -1)).toBe("2026-02-28");
    expect(sumarDias("2026-12-31", 1)).toBe("2027-01-01");
  });
});

describe("inicioSemana", () => {
  it("devuelve el lunes de la semana", () => {
    expect(inicioSemana("2026-12-21")).toBe("2026-12-21"); // lunes
    expect(inicioSemana("2026-12-27")).toBe("2026-12-21"); // domingo
    expect(inicioSemana("2026-12-24")).toBe("2026-12-21");
  });
  it("cruza meses y años", () => {
    expect(inicioSemana("2026-10-01")).toBe("2026-09-28");
    expect(inicioSemana("2027-01-02")).toBe("2026-12-28");
  });
});
