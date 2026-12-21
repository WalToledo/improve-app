const formato = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Argentina/Buenos_Aires",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** Día calendario argentino (YYYY-MM-DD) del instante dado. */
export function fechaDelDia(instante: Date = new Date()): string {
  return formato.format(instante);
}

const formatoHora = new Intl.DateTimeFormat("en-GB", {
  timeZone: "America/Argentina/Buenos_Aires",
  hour: "numeric",
  hourCycle: "h23",
});

/** Hora argentina (0–23) del instante dado. */
export function horaDelDia(instante: Date = new Date()): number {
  return Number(formatoHora.format(instante));
}

const formatoMinutos = new Intl.DateTimeFormat("en-GB", {
  timeZone: "America/Argentina/Buenos_Aires",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/** Minutos desde la medianoche argentina (0–1439) del instante dado. */
export function minutosDelDia(instante: Date = new Date()): number {
  const [h, m] = formatoMinutos.format(instante).split(":").map(Number);
  return h * 60 + m;
}

/** Día de la semana de una fecha YYYY-MM-DD: 0 = domingo … 6 = sábado. */
export function diaSemana(fecha: string): number {
  return new Date(`${fecha}T00:00:00Z`).getUTCDay();
}

/** Suma (o resta) días a una fecha YYYY-MM-DD. */
export function sumarDias(fecha: string, dias: number): string {
  const d = new Date(`${fecha}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}

/** Lunes de la semana de una fecha YYYY-MM-DD. */
export function inicioSemana(fecha: string): string {
  return sumarDias(fecha, -((diaSemana(fecha) + 6) % 7));
}
