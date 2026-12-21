"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { borrarItem, editarItem } from "@/lib/registro/acciones";
import { COMIDAS, NOMBRE_COMIDA, macrosItem, type Comida, type Item } from "@/lib/registro/calculo";

const fmt = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 0 });

/** Título del día; tocarlo abre el selector de fecha nativo. */
export function SelectorFecha({ fecha, hoy, titulo }: { fecha: string; hoy: string; titulo: string }) {
  const router = useRouter();
  return (
    <label className="pressable relative flex-1 text-center">
      <h1 className="text-3xl font-bold">{titulo}</h1>
      <input
        type="date"
        aria-label="Elegir fecha"
        value={fecha}
        max={hoy}
        onChange={(e) => e.target.value && router.push(`/?fecha=${e.target.value}`)}
        className="absolute inset-0 opacity-0"
      />
    </label>
  );
}

export function Flecha({ href, dir }: { href?: string; dir: "anterior" | "siguiente" }) {
  const icono = (
    <svg viewBox="0 0 24 24" className="size-6" aria-hidden>
      <path
        d={dir === "anterior" ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7"}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
  const clase = "flex size-12 items-center justify-center rounded-full bg-surface";
  const label = dir === "anterior" ? "Día anterior" : "Día siguiente";
  if (!href) return <span aria-hidden className={`${clase} opacity-30`}>{icono}</span>;
  return (
    <Link href={href} aria-label={label} className={`pressable ${clase}`}>
      {icono}
    </Link>
  );
}

type ItemDia = Item & { id: number; nombre: string; comida: Comida };

/** Un ítem del día: tocarlo abre una hoja para cambiar gramos/comida o borrarlo. */
export function ItemDelDia({ item }: { item: ItemDia }) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const [gramos, setGramos] = useState("");
  const [comida, setComida] = useState(item.comida);
  const [error, setError] = useState<string>();
  const [pendiente, empezar] = useTransition();
  const g = Number(gramos.trim().replace(",", "."));
  const kcal = macrosItem({ ...item, gramos: Number.isFinite(g) ? g : 0 }).kcal;

  const abrir = () => {
    setGramos(String(item.gramos).replace(".", ","));
    setComida(item.comida);
    setError(undefined);
    dialogo.current?.showModal();
  };
  const correr = (accion: () => Promise<{ ok: boolean; error?: string }>) =>
    empezar(async () => {
      const r = await accion();
      if (!r.ok) return setError(r.error);
      dialogo.current?.close();
    });

  return (
    <li className="border-t border-line first:border-t-0">
      <button onClick={abrir} className="pressable flex w-full items-baseline gap-3 py-3 text-left">
        <span className="flex-1 first-letter:uppercase">{item.nombre}</span>
        <span className="text-sm text-muted">{fmt.format(item.gramos)} g</span>
        <span className="num w-20 text-right text-lg">{fmt.format(macrosItem(item).kcal)} kcal</span>
      </button>
      <dialog
        ref={dialogo}
        aria-label={`Editar ${item.nombre}`}
        className="mx-auto mt-auto mb-0 w-full max-w-md rounded-t-card bg-surface p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] text-ink backdrop:bg-black/40"
      >
        <div className="flex flex-col gap-4">
          <h2 className="text-xl font-semibold first-letter:uppercase">{item.nombre}</h2>
          <Field label="Gramos" inputMode="decimal" value={gramos} onChange={(e) => setGramos(e.target.value)} />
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
          <p className="text-muted">
            <span className="num text-2xl text-ink">{fmt.format(kcal)}</span> kcal
          </p>
          {error && (
            <p role="alert" className="text-sm text-error">
              {error}
            </p>
          )}
          <Button loading={pendiente} onClick={() => correr(() => editarItem({ id: item.id, gramos: g, comida }))}>
            Guardar cambios
          </Button>
          <div className="grid grid-cols-2 gap-3">
            <Button variant="secondary" disabled={pendiente} onClick={() => dialogo.current?.close()}>
              Cancelar
            </Button>
            <Button variant="danger" disabled={pendiente} onClick={() => correr(() => borrarItem(item.id))}>
              Borrar
            </Button>
          </div>
        </div>
      </dialog>
    </li>
  );
}
