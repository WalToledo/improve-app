import { describe, expect, it } from "vitest";
import { calcularMeta, edad, type DatosPerfil } from "@/lib/meta/calculo";

const hombre: DatosPerfil = {
  sexo: "hombre",
  fechaNacimiento: "1995-06-10",
  alturaCm: 180,
  actividad: "moderado",
  ritmoKgSemana: 0.5,
};
const mujer: DatosPerfil = {
  sexo: "mujer",
  fechaNacimiento: "1990-03-01",
  alturaCm: 165,
  actividad: "ligero",
  ritmoKgSemana: 0.5,
};
const HOY = "2025-12-21";

describe("edad", () => {
  it("cumple años el mismo día", () => {
    expect(edad("1995-12-21", "2025-12-21")).toBe(30);
    expect(edad("1995-12-21", "2025-12-20")).toBe(29);
  });
});

describe("calcularMeta", () => {
  it("hombre: valores calculados a mano", () => {
    // TMB = 900 + 1125 − 150 + 5 = 1880; ×1.55 = 2914; −550 = 2364 → 2360
    const m = calcularMeta(hombre, 90, HOY);
    expect(m).toMatchObject({ kcal: 2360, proteina: 162, grasa: 66, carbos: 280, pisoAplicado: false });
  });

  it("mujer: valores calculados a mano", () => {
    // TMB = 700 + 1031.25 − 175 − 161 = 1395.25; ×1.375 = 1918.5; −550 = 1368.5 → 1370
    const m = calcularMeta(mujer, 70, HOY);
    expect(m).toMatchObject({ kcal: 1370, proteina: 126, grasa: 38, carbos: 131, pisoAplicado: false });
  });

  it("aplica el piso cuando el déficit es muy agresivo", () => {
    const m = calcularMeta({ ...mujer, fechaNacimiento: "1985-01-01", alturaCm: 160, actividad: "sedentario", ritmoKgSemana: 0.75 }, 60, HOY);
    expect(m.kcal).toBe(1200);
    expect(m.pisoAplicado).toBe(true);
    expect(calcularMeta({ ...hombre, actividad: "sedentario", alturaCm: 150, fechaNacimiento: "1945-01-01", ritmoKgSemana: 0.75 }, 50, HOY).kcal).toBe(1500);
  });

  it("los carbos nunca quedan negativos", () => {
    // Piso de 1200 con mucho peso: proteína + grasa superan las kcal.
    const m = calcularMeta({ ...mujer, fechaNacimiento: "1945-01-01", alturaCm: 150, actividad: "sedentario", ritmoKgSemana: 0.75 }, 130, HOY);
    expect(m.pisoAplicado).toBe(true);
    expect(m.carbos).toBe(0);
  });

  it("cada override reemplaza solo su valor", () => {
    const m = calcularMeta({ ...hombre, overrideKcal: 2000, overrideGrasa: null }, 90, HOY);
    expect(m.kcal).toBe(2000);
    expect(m.calculado.kcal).toBe(2360);
    expect(m).toMatchObject({ proteina: 162, grasa: 66, carbos: 280 });
    expect(calcularMeta({ ...hombre, overrideProteina: 180 }, 90, HOY).proteina).toBe(180);
  });

  it("más peso sube la meta", () => {
    expect(calcularMeta(hombre, 95, HOY).kcal).toBeGreaterThan(calcularMeta(hombre, 90, HOY).kcal);
  });
});
