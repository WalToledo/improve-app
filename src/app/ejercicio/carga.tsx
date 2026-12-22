"use client";

import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { guardarEjercicios } from "@/lib/ejercicio/acciones";
import { FRACCION_META, kcalEjercicio } from "@/lib/ejercicio/calculo";
import { Microfono } from "../agregar/microfono";

type Propuesta = {
  nombre: string;
  minutos: number;
  met: number | null;
  kcal: number;
};
type Fila = {
  clave: number;
  nombre: string;
  minutos: string;
  kcal: string;
  met: number | null;
};

const fmt = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 1 });
const entero = (v: string) =>
  v.trim() === "" ? NaN : Number(v.trim().replace(",", "."));
let siguiente = 0;
const fila = (p?: Propuesta): Fila => ({
  clave: siguiente++,
  nombre: p?.nombre ?? "",
  minutos: p ? String(p.minutos) : "",
  kcal: p ? String(p.kcal) : "",
  met: p?.met ?? null,
});

const ERRORES: Record<string, string> = {
  no_es_comida: "No reconocí una actividad física. Probá describirlo distinto.",
  cuota: "Se agotó la cuota gratis de la IA por ahora. Cargalo a mano.",
};

/** Texto o voz → actividades con kcal (MET × peso × horas) → revisar → guardar. */
export function CargaEjercicio({ fecha }: { fecha: string }) {
  const id = useId();
  const router = useRouter();
  const [texto, setTexto] = useState("");
  const [filas, setFilas] = useState<Fila[] | null>(null);
  const [kg, setKg] = useState<number | null>(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string>();
  const [guardando, empezar] = useTransition();

  const analizar = async () => {
    setCargando(true);
    setError(undefined);
    try {
      const res = await fetch("/api/analizar/ejercicio", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ texto }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok) {
        setKg(json.kg);
        setFilas(json.items.map(fila));
      } else
        setError(
          res.status === 400
            ? json.error
            : (ERRORES[json.error] ?? "No pude analizarlo. Probá de nuevo."),
        );
    } catch {
      setError("No pude analizarlo. Probá de nuevo.");
    } finally {
      setCargando(false);
    }
  };

  const cambiar = (
    f: Fila,
    campo: "nombre" | "minutos" | "kcal",
    valor: string,
  ) =>
    setFilas((fs) =>
      fs!.map((x) => {
        if (x.clave !== f.clave) return x;
        const nueva = { ...x, [campo]: valor };
        // Cambiar minutos recalcula con el MET; tocar las kcal las deja a mano.
        if (campo === "minutos" && x.met != null && kg && entero(valor) > 0)
          nueva.kcal = String(kcalEjercicio(x.met, kg, entero(valor)));
        if (campo === "kcal") nueva.met = null;
        return nueva;
      }),
    );

  const totalKcal = (filas ?? []).reduce(
    (s, f) => s + (entero(f.kcal) || 0),
    0,
  );

  const guardar = () => {
    const items = filas!.map((f) => ({
      nombre: f.nombre,
      minutos: Math.round(entero(f.minutos)),
      kcal: Math.round(entero(f.kcal)),
      met: f.met,
    }));
    if (
      items.some(
        (i) => !i.nombre.trim() || !(i.minutos > 0) || Number.isNaN(i.kcal),
      )
    )
      return setError("Completá nombre, minutos y kcal de cada actividad.");
    setError(undefined);
    empezar(async () => {
      const r = await guardarEjercicios({ fecha, items });
      if (!r.ok) return setError(r.error);
      router.push(`/?fecha=${fecha}`);
    });
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <label htmlFor={id} className="text-sm font-medium text-muted">
          ¿Qué ejercicio hiciste?
        </label>
        <textarea
          id={id}
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          maxLength={500}
          rows={2}
          placeholder="Ej: 2 horas corriendo tranqui"
          className="rounded-control border border-line bg-surface px-4 py-3 text-ink outline-none placeholder:text-muted/70 focus:border-brand"
        />
        <Microfono
          onTexto={(t) =>
            setTexto((v) =>
              [v.trim(), t].filter(Boolean).join(" ").slice(0, 500),
            )
          }
        />
        <Button
          variant={filas ? "secondary" : "primary"}
          loading={cargando}
          disabled={!texto.trim()}
          onClick={analizar}
        >
          {cargando ? "Calculando…" : "Calcular"}
        </Button>
        {!filas && (
          <Button variant="ghost" onClick={() => setFilas([fila()])}>
            O cargalo a mano (kcal del reloj o Strava)
          </Button>
        )}
        {error && !filas && (
          <p role="alert" className="text-sm text-error">
            {error}
          </p>
        )}
      </div>

      {filas && (
        <section aria-label="Revisión" className="flex flex-col gap-3">
          <h2 className="text-lg font-semibold">Revisá antes de guardar</h2>
          <ul aria-label="Actividades" className="flex flex-col gap-3">
            {filas.map((f) => (
              <li
                key={f.clave}
                className="flex flex-col gap-3 rounded-card bg-surface p-4"
              >
                <Field
                  label="Actividad"
                  value={f.nombre}
                  placeholder="Ej: Correr"
                  onChange={(e) => cambiar(f, "nombre", e.target.value)}
                />
                <div className="grid grid-cols-2 gap-3">
                  <Field
                    label="Minutos"
                    inputMode="numeric"
                    value={f.minutos}
                    placeholder="60"
                    onChange={(e) => cambiar(f, "minutos", e.target.value)}
                  />
                  <Field
                    label="Kcal quemadas"
                    inputMode="numeric"
                    value={f.kcal}
                    placeholder="0"
                    onChange={(e) => cambiar(f, "kcal", e.target.value)}
                  />
                </div>
                <p className="text-sm text-muted">
                  {f.met != null && kg
                    ? `Calculado con MET ${fmt.format(f.met)} y tu peso de ${fmt.format(kg)} kg.`
                    : "Kcal cargadas a mano."}
                </p>
                {filas.length > 1 && (
                  <Button
                    variant="danger"
                    className="self-start"
                    aria-label={`Quitar ${f.nombre || "actividad"}`}
                    onClick={() =>
                      setFilas((fs) => fs!.filter((x) => x.clave !== f.clave))
                    }
                  >
                    Quitar
                  </Button>
                )}
              </li>
            ))}
          </ul>
          <div className="flex items-baseline justify-between rounded-control bg-surface-2 px-4 py-3">
            <span className="font-medium">Suma a tu meta</span>
            <span aria-label="Suma a la meta" className="num text-2xl">
              +{fmt.format(Math.round(totalKcal * FRACCION_META))} kcal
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
        </section>
      )}
    </div>
  );
}
