"use client";

import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import type { Comida } from "@/lib/registro/calculo";
import { AvisoError, Revision, useAnalisis } from "./analisis";
import { Microfono } from "./microfono";

type Props = { fecha: string; comida: Comida; buscarHref: string };

/** Pestaña Texto: describís lo que comiste, la IA lo separa en ítems y pasan a la revisión. */
export function CargaTexto({ fecha, comida, buscarHref }: Props) {
  const id = useId();
  const [texto, setTexto] = useState("");
  const { analizar, cargando, fallo, revision, setRevision } = useAnalisis("/api/analizar/texto");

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
        <Microfono onTexto={(t) => setTexto((v) => [v.trim(), t].filter(Boolean).join(" ").slice(0, 500))} />
        {fallo && <AvisoError fallo={fallo} buscarHref={buscarHref} />}
        <Button
          variant={revision ? "secondary" : "primary"}
          loading={cargando}
          disabled={!texto.trim()}
          onClick={() => analizar(JSON.stringify({ texto }), { "content-type": "application/json" })}
        >
          {cargando ? "Analizando…" : "Analizar"}
        </Button>
        {!revision && (
          <Button variant="ghost" onClick={() => setRevision({ n: 0, items: [] })}>
            O cargalo a mano
          </Button>
        )}
      </div>
      {revision && <Revision revision={revision} fecha={fecha} comida={comida} fuente="texto" />}
    </div>
  );
}
