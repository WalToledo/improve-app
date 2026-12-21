"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { RevisionItems } from "@/components/revision-items";
import { Button } from "@/components/ui/button";
import type { ErrorAnalisis, ItemPropuesto } from "@/lib/ai/types";
import type { Comida } from "@/lib/registro/calculo";

const MENSAJES: Record<ErrorAnalisis, string> = {
  no_es_comida: "No reconocí comida en el texto. Probá describirlo distinto.",
  cuota: "Se agotó la cuota gratis de la IA por ahora.",
  invalido: "No pude analizarlo. Probá de nuevo.",
  red: "No pude analizarlo. Probá de nuevo.",
};

type Props = { fecha: string; comida: Comida; buscarHref: string };

/** Pestaña Texto: describís lo que comiste, la IA lo separa en ítems y pasan a la revisión. */
export function CargaTexto({ fecha, comida, buscarHref }: Props) {
  const id = useId();
  const [texto, setTexto] = useState("");
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<ErrorAnalisis | "entrada">();
  // null = todavía no hay revisión; cada análisis nuevo remonta la revisión con sus ítems.
  const [revision, setRevision] = useState<{ n: number; items: ItemPropuesto[] } | null>(null);

  const analizar = async () => {
    setCargando(true);
    setError(undefined);
    try {
      const res = await fetch("/api/analizar/texto", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ texto }),
      });
      const json = await res.json().catch(() => ({ error: "red" }));
      if (res.ok) setRevision((r) => ({ n: (r?.n ?? 0) + 1, items: json.items }));
      else setError(res.status === 400 ? "entrada" : (json.error as ErrorAnalisis) in MENSAJES ? json.error : "red");
    } catch {
      setError("red");
    } finally {
      setCargando(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <label htmlFor={id} className="text-sm font-medium text-muted">
          ¿Qué comiste?
        </label>
        <textarea
          id={id}
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          maxLength={500}
          rows={3}
          placeholder="Ej: 200 g de milanesa con puré y una coca chica"
          className="rounded-control border border-line bg-surface px-4 py-3 text-ink outline-none placeholder:text-muted/70 focus:border-brand"
        />
        {error && (
          <div role="alert" className="flex flex-col gap-3 rounded-control bg-error-soft px-4 py-3 text-sm text-error">
            <p>{error === "entrada" ? "Escribí entre 1 y 500 caracteres." : MENSAJES[error]}</p>
            {error !== "no_es_comida" && error !== "entrada" && (
              <div className="flex gap-3">
                <Link href={buscarHref} className="pressable font-semibold underline">
                  Buscar alimento
                </Link>
                <Link href={buscarHref} className="pressable font-semibold underline">
                  Mis alimentos
                </Link>
              </div>
            )}
          </div>
        )}
        <Button variant={revision ? "secondary" : "primary"} loading={cargando} disabled={!texto.trim()} onClick={analizar}>
          {cargando ? "Analizando…" : "Analizar"}
        </Button>
        {!revision && (
          <Button variant="ghost" onClick={() => setRevision({ n: 0, items: [] })}>
            O cargalo a mano
          </Button>
        )}
      </div>

      {revision && (
        <section aria-label="Revisión" className="flex flex-col gap-3">
          <h2 className="text-lg font-semibold">Revisá antes de guardar</h2>
          <RevisionItems key={revision.n} items={revision.items} fecha={fecha} comida={comida} fuente="texto" />
        </section>
      )}
    </div>
  );
}
