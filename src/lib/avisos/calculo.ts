import type { Comida } from "@/lib/registro/calculo";

export const TIPOS_AVISO = ["desayuno", "almuerzo", "merienda", "cena", "peso", "resumen"] as const;
export type TipoAviso = (typeof TIPOS_AVISO)[number];
export type Aviso = { tipo: TipoAviso; activo: boolean; hora: string; ultimoEnvio: string | null };

export const AVISO_DEFAULT: Record<TipoAviso, { activo: boolean; hora: string }> = {
  desayuno: { activo: true, hora: "09:00" },
  almuerzo: { activo: true, hora: "13:30" },
  merienda: { activo: true, hora: "17:30" },
  cena: { activo: true, hora: "21:30" },
  peso: { activo: true, hora: "08:00" }, // solo los lunes
  resumen: { activo: false, hora: "22:30" },
};

export const NOMBRE_AVISO: Record<TipoAviso, string> = {
  desayuno: "Desayuno",
  almuerzo: "Almuerzo",
  merienda: "Merienda",
  cena: "Cena",
  peso: "Pesarte (lunes)",
  resumen: "Resumen del día",
};

/** Todos los avisos: los guardados y, para el resto, los valores por defecto. */
export function completarAvisos(guardados: Aviso[]): Aviso[] {
  return TIPOS_AVISO.map(
    (tipo) => guardados.find((a) => a.tipo === tipo) ?? { tipo, ...AVISO_DEFAULT[tipo], ultimoEnvio: null },
  );
}

const aMinutos = (hora: string) => {
  const [h, m] = hora.split(":").map(Number);
  return h * 60 + m;
};

/** Pasadas 2 h de la hora del aviso ya no se manda (p. ej. tras una caída del programador). */
const VENTANA_MIN = 120;

type Ahora = { fecha: string; minutos: number; diaSemana: number };
type Estado = { comidasCargadas: Set<Comida>; pesoHoy: boolean };

/** Avisos que hay que mandar ahora: llegó su hora, no se mandó hoy y todavía tienen sentido. */
export function avisosQueTocan(avisos: Aviso[], ahora: Ahora, estado: Estado): TipoAviso[] {
  return avisos
    .filter((a) => {
      if (!a.activo || a.ultimoEnvio === ahora.fecha) return false;
      const pasados = ahora.minutos - aMinutos(a.hora);
      if (pasados < 0 || pasados >= VENTANA_MIN) return false;
      if (a.tipo === "peso") return ahora.diaSemana === 1 && !estado.pesoHoy;
      if (a.tipo === "resumen") return true;
      return !estado.comidasCargadas.has(a.tipo);
    })
    .map((a) => a.tipo);
}
