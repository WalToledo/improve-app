const R = 88;
const LARGO = 2 * Math.PI * R;

const formato = new Intl.NumberFormat("es-AR");

/** Anillo de kcal consumidas vs meta (+ lo ganado con ejercicio). Pasada la meta, se completa en color de error. */
export function KcalRing({
  consumidas,
  meta: base,
  extra = 0,
}: {
  consumidas: number;
  meta: number;
  extra?: number;
}) {
  const meta = base + extra;
  const pasado = consumidas > meta;
  const progreso = meta > 0 ? Math.min(consumidas / meta, 1) : 0;
  const diferencia = Math.round(Math.abs(meta - consumidas));
  return (
    <figure className="@container relative mx-auto aspect-square w-full max-w-60">
      <svg viewBox="0 0 200 200" className="-rotate-90" aria-hidden>
        <circle
          cx="100"
          cy="100"
          r={R}
          fill="none"
          strokeWidth="14"
          className="stroke-surface-2"
        />
        <circle
          cx="100"
          cy="100"
          r={R}
          fill="none"
          strokeWidth="14"
          strokeLinecap="round"
          strokeDasharray={LARGO}
          strokeDashoffset={LARGO * (1 - progreso)}
          className={`transition-[stroke-dashoffset] duration-700 ease-out ${pasado ? "stroke-error" : "stroke-kcal"}`}
        />
      </svg>
      <figcaption className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="num text-[24cqw] leading-none">
          {formato.format(Math.round(consumidas))}
        </span>
        <span className="mt-1 text-[7cqw] text-muted">
          de {formato.format(base)}
          {extra > 0 && (
            <span className="text-ok"> + {formato.format(extra)}</span>
          )}{" "}
          kcal
        </span>
        <span
          className={`mt-[4cqw] text-[7cqw] font-semibold ${pasado ? "text-error" : "text-ink"}`}
        >
          {pasado
            ? `${formato.format(diferencia)} de más`
            : `Quedan ${formato.format(diferencia)}`}
        </span>
      </figcaption>
    </figure>
  );
}
