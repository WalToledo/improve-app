"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import type { ItemPropuesto } from "@/lib/ai/types";
import { guardarItems, type Fuente } from "@/lib/registro/acciones";
import { COMIDAS, NOMBRE_COMIDA, macrosItem, totalesDia, type Comida } from "@/lib/registro/calculo";

type Campos = Record<keyof ItemPropuesto, string>;
type Fila = Campos & { clave: number; fuente?: Fuente };
export type ItemRevision = ItemPropuesto & { fuente?: Fuente };

const CAMPOS_100 = [
  ["kcal100", "Kcal"],
  ["proteina100", "Proteína (g)"],
  ["carbos100", "Carbos (g)"],
  ["grasa100", "Grasas (g)"],
] as const;

// "12,5" → 12.5: en el celular el teclado decimal argentino usa coma.
const aNumero = (v: string) => {
  const n = Number(v.trim().replace(",", "."));
  return v.trim() === "" || !Number.isFinite(n) ? NaN : n;
};
const aTexto = (n: number) => String(Math.round(n * 10) / 10).replace(".", ",");
const fmt = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 0 });

let siguienteClave = 0;
const fila = (i?: ItemRevision): Fila => ({
  clave: siguienteClave++,
  fuente: i?.fuente,
  nombre: i?.nombre ?? "",
  gramos: i ? aTexto(i.gramos) : "",
  kcal100: i ? aTexto(i.kcal100) : "",
  proteina100: i ? aTexto(i.proteina100) : "",
  carbos100: i ? aTexto(i.carbos100) : "",
  grasa100: i ? aTexto(i.grasa100) : "",
});

/** Lo que se calcula de una fila a medio tipear: lo vacío o inválido cuenta como 0. */
const numeros = (f: Fila) => ({
  gramos: aNumero(f.gramos) || 0,
  kcal100: aNumero(f.kcal100) || 0,
  proteina100: aNumero(f.proteina100) || 0,
  carbos100: aNumero(f.carbos100) || 0,
  grasa100: aNumero(f.grasa100) || 0,
});

type Props = {
  items: ItemRevision[];
  fecha: string;
  comida: Comida;
  /** Fuente de los ítems que no traen la suya (incluidos los agregados a mano). */
  fuente: Fuente;
};

/** Revisión editable de ítems antes de guardarlos. La usan texto, foto y búsqueda (005–007). */
export function RevisionItems({ items, fecha, comida: comidaInicial, fuente }: Props) {
  const router = useRouter();
  const [filas, setFilas] = useState(() => (items.length ? items.map(fila) : [fila()]));
  const [comida, setComida] = useState(comidaInicial);
  const [error, setError] = useState<string>();
  const [guardando, empezar] = useTransition();
  const total = totalesDia(filas.map(numeros));

  const cambiar = (clave: number, campo: keyof Campos, valor: string) =>
    setFilas((fs) => fs.map((f) => (f.clave === clave ? { ...f, [campo]: valor } : f)));

  const guardar = () => {
    const invalida = filas.find((f) => [f.gramos, ...CAMPOS_100.map(([c]) => f[c])].some((v) => Number.isNaN(aNumero(v))));
    if (invalida) return setError(`Revisá los números de "${invalida.nombre || "el ítem sin nombre"}"`);
    setError(undefined);
    empezar(async () => {
      const r = await guardarItems({ fecha, comida, fuente, items: filas.map((f) => ({ nombre: f.nombre, fuente: f.fuente, ...numeros(f) })) });
      if (!r.ok) return setError(r.error);
      router.push(`/?fecha=${fecha}`);
    });
  };

  return (
    <div className="flex flex-col gap-4">
      <ul aria-label="Ítems a guardar" className="flex flex-col gap-3">
        {filas.map((f, n) => {
          const m = macrosItem(numeros(f));
          return (
            <li key={f.clave} className="flex flex-col gap-3 rounded-card bg-surface p-4">
              <div className="flex items-end gap-3">
                <Field
                  label="Alimento"
                  className="flex-1"
                  value={f.nombre}
                  placeholder="Ej: arroz blanco"
                  onChange={(e) => cambiar(f.clave, "nombre", e.target.value)}
                />
                <Field
                  label="Gramos"
                  className="w-24"
                  inputMode="decimal"
                  value={f.gramos}
                  placeholder="100"
                  onChange={(e) => cambiar(f.clave, "gramos", e.target.value)}
                />
              </div>
              <p className="text-sm text-muted" aria-live="polite">
                <span className="num text-base text-ink">{fmt.format(m.kcal)}</span> kcal · P {fmt.format(m.proteina)} g · C{" "}
                {fmt.format(m.carbos)} g · G {fmt.format(m.grasa)} g
              </p>
              <details open={!items.length}>
                <summary className="pressable cursor-pointer text-sm font-semibold text-brand">Valores por 100 g</summary>
                <div className="mt-3 grid grid-cols-2 gap-3">
                  {CAMPOS_100.map(([campo, label]) => (
                    <Field
                      key={campo}
                      label={label}
                      inputMode="decimal"
                      value={f[campo]}
                      placeholder="0"
                      onChange={(e) => cambiar(f.clave, campo, e.target.value)}
                    />
                  ))}
                </div>
              </details>
              {filas.length > 1 && (
                <Button
                  variant="danger"
                  type="button"
                  className="self-start"
                  aria-label={`Quitar ${f.nombre || `ítem ${n + 1}`}`}
                  onClick={() => setFilas((fs) => fs.filter((x) => x.clave !== f.clave))}
                >
                  Quitar
                </Button>
              )}
            </li>
          );
        })}
      </ul>

      <Button variant="ghost" type="button" className="self-start px-0" onClick={() => setFilas((fs) => [...fs, fila()])}>
        + Agregar ítem
      </Button>

      <label className="flex flex-col gap-1.5">
        <span className="text-sm font-medium text-muted">Comida</span>
        <select
          value={comida}
          onChange={(e) => setComida(e.target.value as Comida)}
          className="min-h-12 rounded-control border border-line bg-surface px-4 text-ink outline-none focus:border-brand"
        >
          {COMIDAS.map((c) => (
            <option key={c} value={c}>
              {NOMBRE_COMIDA[c]}
            </option>
          ))}
        </select>
      </label>

      <div className="flex items-baseline justify-between rounded-control bg-surface-2 px-4 py-3">
        <span className="font-medium">Total</span>
        <span aria-label="Total a guardar" className="num text-2xl">
          {fmt.format(total.kcal)} kcal
        </span>
      </div>

      {error && (
        <p role="alert" className="text-sm text-error">
          {error}
        </p>
      )}
      <Button loading={guardando} onClick={guardar}>
        Guardar
      </Button>
    </div>
  );
}
