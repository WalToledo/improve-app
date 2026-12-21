const colores = { proteina: "bg-proteina", carbos: "bg-carbos", grasa: "bg-grasa" };
const nombres = { proteina: "Proteína", carbos: "Carbohidratos", grasa: "Grasas" };

/** Barra de un macro en gramos, consumido vs meta. */
export function MacroBar({ macro, consumido, meta }: { macro: keyof typeof colores; consumido: number; meta: number }) {
  const progreso = meta > 0 ? Math.min(consumido / meta, 1) : 0;
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between text-sm">
        <span className="font-medium">{nombres[macro]}</span>
        <span className="text-muted">
          <span className="num text-base text-ink">{Math.round(consumido)}</span>
          {meta > 0 ? ` / ${Math.round(meta)} g` : " g"}
        </span>
      </div>
      <div
        role="meter"
        aria-label={nombres[macro]}
        aria-valuemin={0}
        aria-valuemax={meta}
        aria-valuenow={Math.round(consumido)}
        className="h-2.5 overflow-hidden rounded-full bg-surface-2"
      >
        <div
          className={`h-full rounded-full transition-[width] duration-500 ease-out ${colores[macro]}`}
          style={{ width: `${progreso * 100}%` }}
        />
      </div>
    </div>
  );
}
