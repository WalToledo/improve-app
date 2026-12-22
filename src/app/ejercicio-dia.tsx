"use client";

import { useRef, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { borrarEjercicio, editarEjercicio } from "@/lib/ejercicio/acciones";

type Ejercicio = { id: number; nombre: string; minutos: number; kcal: number };
const fmt = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 0 });

/** Fila de ejercicio en Hoy; tocarla abre la edición (minutos y kcal) o el borrado. */
export function ItemEjercicio({ item }: { item: Ejercicio }) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const [minutos, setMinutos] = useState("");
  const [kcal, setKcal] = useState("");
  const [error, setError] = useState<string>();
  const [pendiente, empezar] = useTransition();

  const abrir = () => {
    setMinutos(String(item.minutos));
    setKcal(String(item.kcal));
    setError(undefined);
    dialogo.current?.showModal();
  };
  // Las kcal son proporcionales a los minutos: al cambiarlos se escalan.
  const alCambiarMinutos = (v: string) => {
    setMinutos(v);
    const m = Number(v);
    if (m > 0) setKcal(String(Math.round((item.kcal * m) / item.minutos)));
  };
  const correr = (accion: () => Promise<{ ok: boolean; error?: string }>) =>
    empezar(async () => {
      const r = await accion();
      if (!r.ok) return setError(r.error);
      dialogo.current?.close();
    });

  return (
    <li className="border-t border-line first:border-t-0">
      <button
        onClick={abrir}
        className="pressable flex w-full items-baseline gap-3 py-3 text-left"
      >
        <span className="flex-1 first-letter:uppercase">{item.nombre}</span>
        <span className="text-sm text-muted">
          {fmt.format(item.minutos)} min
        </span>
        <span className="num w-24 text-right text-lg">
          {fmt.format(item.kcal)} kcal
        </span>
      </button>
      <dialog
        ref={dialogo}
        aria-label={`Editar ${item.nombre}`}
        className="mx-auto mt-auto mb-0 w-full max-w-md rounded-t-card bg-surface p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] text-ink backdrop:bg-black/40"
      >
        <div className="flex flex-col gap-4">
          <h2 className="text-xl font-semibold first-letter:uppercase">
            {item.nombre}
          </h2>
          <div className="grid grid-cols-2 gap-3">
            <Field
              label="Minutos"
              inputMode="numeric"
              value={minutos}
              onChange={(e) => alCambiarMinutos(e.target.value)}
            />
            <Field
              label="Kcal quemadas"
              inputMode="numeric"
              value={kcal}
              onChange={(e) => setKcal(e.target.value)}
            />
          </div>
          {error && (
            <p role="alert" className="text-sm text-error">
              {error}
            </p>
          )}
          <Button
            loading={pendiente}
            onClick={() =>
              correr(() =>
                editarEjercicio({
                  id: item.id,
                  minutos: Math.round(Number(minutos)),
                  kcal: Math.round(Number(kcal)),
                }),
              )
            }
          >
            Guardar cambios
          </Button>
          <div className="grid grid-cols-2 gap-3">
            <Button
              variant="secondary"
              disabled={pendiente}
              onClick={() => dialogo.current?.close()}
            >
              Cancelar
            </Button>
            <Button
              variant="danger"
              disabled={pendiente}
              onClick={() => correr(() => borrarEjercicio(item.id))}
            >
              Borrar
            </Button>
          </div>
        </div>
      </dialog>
    </li>
  );
}
