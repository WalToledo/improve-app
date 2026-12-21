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
