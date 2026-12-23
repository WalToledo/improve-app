"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { borrarItem, editarItem } from "@/lib/registro/acciones";
import { COMIDAS, NOMBRE_COMIDA, macrosItem, type Comida, type Item } from "@/lib/registro/calculo";

const fmt = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 0 });

/** Título del día con "▾"; tocarlo abre el selector de fecha nativo. */
export function SelectorFecha({ fecha, hoy, titulo }: { fecha: string; hoy: string; titulo: string }) {
  const router = useRouter();
  return (
    <label className="pressable relative flex items-center gap-1.5 self-start">
      <h1 className="text-3xl font-bold">{titulo}</h1>
      <svg viewBox="0 0 24 24" className="size-5 text-muted" aria-hidden>
        <path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <input
        type="date"
        aria-label="Elegir fecha"
        value={fecha}
        max={hoy}
        onChange={(e) => e.target.value && router.push(e.target.value === hoy ? "/" : `/?fecha=${e.target.value}`)}
        className="absolute inset-0 opacity-0"
      />
    </label>
  );
}

const INICIALES = ["L", "M", "M", "J", "V", "S", "D"];
const NOMBRE_DIA = new Intl.DateTimeFormat("es-AR", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });

type TiraProps = { semanas: string[][]; fecha: string; hoy: string; conRegistro: string[] };

/** Semanas (lunes a domingo) como páginas que se deslizan; la del día elegido queda a la vista. */
export function TiraSemanal({ semanas, fecha, hoy, conRegistro }: TiraProps) {
  const tira = useRef<HTMLDivElement>(null);
  const elegida = semanas.findIndex((s) => s.includes(fecha));
  // Semana a la vista: la actualiza el deslizamiento y se restaura si cambia el ancho (rotar el teléfono).
  const pagina = useRef(elegida);
  useLayoutEffect(() => {
    pagina.current = elegida;
    tira.current?.children[elegida]?.scrollIntoView({ block: "nearest", inline: "start" });
  }, [elegida]);
  useEffect(() => {
    const el = tira.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      el.scrollLeft = pagina.current * el.clientWidth;
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const marcados = new Set(conRegistro);

  return (
    <nav
      aria-label="Semana"
      ref={tira}
      onScroll={(e) => (pagina.current = Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
      className="-mx-5 flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none]">
      {semanas.map((dias) => (
        <ol key={dias[0]} className="grid w-full shrink-0 snap-start grid-cols-7 px-3">
          {dias.map((d, i) => {
            const futuro = d > hoy;
            const contenido = (
              <>
                <span className="text-xs font-semibold text-muted">{INICIALES[i]}</span>
                <span
                  className={`num flex size-10 items-center justify-center rounded-full text-lg ${
                    d === fecha ? "bg-brand text-brand-ink" : d === hoy ? "text-brand" : futuro ? "font-normal text-muted" : ""
                  }`}
                >
                  {Number(d.slice(8))}
                </span>
                <span aria-hidden className={`size-1.5 rounded-full ${marcados.has(d) ? "bg-brand" : "bg-transparent"}`} />
              </>
            );
            const clase = "flex flex-col items-center gap-1 py-1";
            const nombre = `${NOMBRE_DIA.format(new Date(`${d}T00:00:00Z`))}${marcados.has(d) ? ", con comidas" : ""}`;
            return (
              <li key={d}>
                {futuro ? (
                  <span aria-hidden className={clase}>{contenido}</span>
                ) : (
                  <Link
                    href={d === hoy ? "/" : `/?fecha=${d}`}
                    aria-label={nombre}
                    aria-current={d === fecha ? "date" : undefined}
                    className={`pressable ${clase}`}
                  >
                    {contenido}
                  </Link>
                )}
              </li>
            );
          })}
        </ol>
      ))}
    </nav>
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
  const m = macrosItem({ ...item, gramos: Number.isFinite(g) ? g : 0 });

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
            <span className="num text-2xl text-ink">{fmt.format(m.kcal)}</span> kcal
          </p>
          <dl className="grid grid-cols-3 gap-3">
            {(
              [
                ["Proteína", m.proteina, "bg-proteina"],
                ["Carbos", m.carbos, "bg-carbos"],
                ["Grasas", m.grasa, "bg-grasa"],
              ] as const
            ).map(([nombre, valor, color]) => (
              <div key={nombre} className="flex flex-col gap-1 rounded-control bg-surface-2 p-3">
                <dt className="flex items-center gap-1.5 text-sm text-muted">
                  <span aria-hidden className={`size-2.5 rounded-full ${color}`} />
                  {nombre}
                </dt>
                <dd className="num text-xl">{fmt.format(valor)} g</dd>
              </div>
            ))}
          </dl>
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
