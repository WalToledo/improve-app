export const COMIDAS = ["desayuno", "almuerzo", "merienda", "cena", "snack"] as const;
export type Comida = (typeof COMIDAS)[number];
export const NOMBRE_COMIDA: Record<Comida, string> = {
  desayuno: "Desayuno",
  almuerzo: "Almuerzo",
  merienda: "Merienda",
  cena: "Cena",
  snack: "Snack",
};

export type Valores100 = { kcal100: number; proteina100: number; carbos100: number; grasa100: number };
export type Item = Valores100 & { gramos: number };
export type Totales = { kcal: number; proteina: number; carbos: number; grasa: number };

export function macrosItem(i: Item): Totales {
  const f = i.gramos / 100;
  return { kcal: i.kcal100 * f, proteina: i.proteina100 * f, carbos: i.carbos100 * f, grasa: i.grasa100 * f };
}

export function totalesDia(items: Item[]): Totales {
  return items.map(macrosItem).reduce(
    (a, m) => ({ kcal: a.kcal + m.kcal, proteina: a.proteina + m.proteina, carbos: a.carbos + m.carbos, grasa: a.grasa + m.grasa }),
    { kcal: 0, proteina: 0, carbos: 0, grasa: 0 },
  );
}

/** Comida según la hora argentina: <11 desayuno, <15 almuerzo, <18 merienda, <22 cena, resto snack. */
export function comidaSugerida(hora: number): Comida {
  if (hora < 11) return "desayuno";
  if (hora < 15) return "almuerzo";
  if (hora < 18) return "merienda";
  if (hora < 22) return "cena";
  return "snack";
}

/** Clave de "Mis alimentos": "  Pan  Lactal " → "pan lactal". */
export function normalizarNombre(nombre: string): string {
  return nombre.trim().replace(/\s+/g, " ").toLocaleLowerCase("es-AR");
}
