/** Parte de las kcal quemadas que se suma a la meta: las estimaciones suelen inflarse y el objetivo es bajar. */
export const FRACCION_META = 0.5;

/** kcal netas = (MET − 1) × peso (kg) × horas: el MET 1 (estar quieto) ya está contado en la meta. */
export function kcalEjercicio(
  met: number,
  kg: number,
  minutos: number,
): number {
  return Math.round(((met - 1) * kg * minutos) / 60);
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
