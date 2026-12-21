export type Sexo = "hombre" | "mujer";
export type Actividad = "sedentario" | "ligero" | "moderado" | "activo" | "muy_activo";

export const FACTOR_ACTIVIDAD: Record<Actividad, number> = {
  sedentario: 1.2,
  ligero: 1.375,
  moderado: 1.55,
  activo: 1.725,
  muy_activo: 1.9,
};
export const PISO_KCAL: Record<Sexo, number> = { hombre: 1500, mujer: 1200 };
export const RITMOS = [0.25, 0.5, 0.75] as const;

export type DatosPerfil = {
  sexo: Sexo;
  fechaNacimiento: string; // YYYY-MM-DD
  alturaCm: number;
  actividad: Actividad;
  ritmoKgSemana: number;
  overrideKcal?: number | null;
  overrideProteina?: number | null;
  overrideCarbos?: number | null;
  overrideGrasa?: number | null;
};

export type Macros = { kcal: number; proteina: number; carbos: number; grasa: number };
export type Meta = Macros & { calculado: Macros; pisoAplicado: boolean };

/** Años cumplidos a la fecha `hoy` (ambas YYYY-MM-DD). */
export function edad(fechaNacimiento: string, hoy: string): number {
  const anios = Number(hoy.slice(0, 4)) - Number(fechaNacimiento.slice(0, 4));
  return hoy.slice(5) >= fechaNacimiento.slice(5) ? anios : anios - 1;
}

/** Meta diaria para bajar de peso: Mifflin-St Jeor × actividad − déficit, con piso y overrides. */
export function calcularMeta(p: DatosPerfil, pesoKg: number, hoy: string): Meta {
  const tmb = 10 * pesoKg + 6.25 * p.alturaCm - 5 * edad(p.fechaNacimiento, hoy) + (p.sexo === "hombre" ? 5 : -161);
  const objetivo = tmb * FACTOR_ACTIVIDAD[p.actividad] - (p.ritmoKgSemana * 7700) / 7;
  const pisoAplicado = objetivo < PISO_KCAL[p.sexo];
  const kcal = Math.round(Math.max(objetivo, PISO_KCAL[p.sexo]) / 10) * 10;
  const proteina = Math.round(1.8 * pesoKg);
  const grasa = Math.round((kcal * 0.25) / 9);
  const carbos = Math.max(0, Math.round((kcal - proteina * 4 - grasa * 9) / 4));
  const calculado = { kcal, proteina, carbos, grasa };
  return {
    kcal: p.overrideKcal ?? kcal,
    proteina: p.overrideProteina ?? proteina,
    carbos: p.overrideCarbos ?? carbos,
    grasa: p.overrideGrasa ?? grasa,
    calculado,
    pisoAplicado,
  };
}
