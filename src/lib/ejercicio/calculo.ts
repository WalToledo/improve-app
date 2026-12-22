/** Parte de las kcal quemadas que se suma a la meta: las estimaciones suelen inflarse y el objetivo es bajar. */
export const FRACCION_META = 0.5;

/** kcal = MET × peso (kg) × horas (Compendio de Actividad Física). */
export function kcalEjercicio(
  met: number,
  kg: number,
  minutos: number,
): number {
  return Math.round((met * kg * minutos) / 60);
}

/** Meta del día con el ejercicio: suma la mitad de lo quemado, todo a carbohidratos. */
export function metaConEjercicio<M extends { kcal: number; carbos: number }>(
  meta: M,
  kcalQuemadas: number,
) {
  const extra = Math.round(kcalQuemadas * FRACCION_META);
  return {
    ...meta,
    kcal: meta.kcal + extra,
    carbos: meta.carbos + Math.round(extra / 4),
    extra,
  };
}
