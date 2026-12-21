import { describe, expect, it } from "vitest";
import { type Aviso, avisosQueTocan, completarAvisos } from "@/lib/avisos/calculo";
import { diaSemana, minutosDelDia } from "@/lib/fecha";

const lunes = "2026-12-21";
const base = completarAvisos([]);
const vacio = { comidasCargadas: new Set<never>(), pesoHoy: false };
const a = (hhmm: string, fecha = lunes) => {
  const [h, m] = hhmm.split(":").map(Number);
  return { fecha, minutos: h * 60 + m, diaSemana: diaSemana(fecha) };
};

describe("avisosQueTocan", () => {
  it("manda la comida a su hora si no está cargada", () => {
    expect(avisosQueTocan(base, a("13:40"), vacio)).toEqual(["almuerzo"]);
    expect(avisosQueTocan(base, a("13:20"), vacio)).toEqual([]);
  });
  it("no manda si la comida ya está cargada o ya se mandó hoy", () => {
    expect(avisosQueTocan(base, a("13:40"), { ...vacio, comidasCargadas: new Set(["almuerzo"] as const) })).toEqual([]);
    const enviado: Aviso[] = completarAvisos([{ tipo: "almuerzo", activo: true, hora: "13:30", ultimoEnvio: lunes }]);
    expect(avisosQueTocan(enviado, a("13:40"), vacio)).toEqual([]);
  });
  it("no manda pasadas 2 horas", () => {
    expect(avisosQueTocan(base, a("15:29"), vacio)).toEqual(["almuerzo"]);
    expect(avisosQueTocan(base, a("15:31"), vacio)).toEqual([]);
  });
  it("peso solo los lunes y si no se pesó", () => {
    expect(avisosQueTocan(base, a("08:10"), vacio)).toEqual(["peso"]);
    expect(avisosQueTocan(base, a("08:10", "2026-12-22"), vacio)).toEqual([]);
    expect(avisosQueTocan(base, a("08:10"), { ...vacio, pesoHoy: true })).toEqual([]);
  });
  it("respeta apagados y horas editadas", () => {
    const av = completarAvisos([
      { tipo: "cena", activo: false, hora: "21:30", ultimoEnvio: null },
      { tipo: "resumen", activo: true, hora: "22:00", ultimoEnvio: null },
    ]);
    expect(avisosQueTocan(av, a("22:05"), vacio)).toEqual(["resumen"]);
  });
});

describe("minutosDelDia", () => {
  it("usa la hora argentina", () => {
    expect(minutosDelDia(new Date("2026-12-21T12:30:00Z"))).toBe(9 * 60 + 30);
    expect(minutosDelDia(new Date("2026-12-22T02:15:00Z"))).toBe(23 * 60 + 15);
  });
});
