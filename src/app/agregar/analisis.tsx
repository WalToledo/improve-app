"use client";

import Link from "next/link";
import { useState } from "react";
import { RevisionItems, type ItemRevision } from "@/components/revision-items";
import type { ErrorAnalisis, ItemPropuesto } from "@/lib/ai/types";
import type { Fuente } from "@/lib/registro/acciones";
import type { Comida } from "@/lib/registro/calculo";

/** `entrada` = el servidor rechazó lo que mandamos (400) y trae su propio mensaje. */
type Fallo = { tipo: ErrorAnalisis } | { tipo: "entrada"; mensaje: string };

const MENSAJES: Record<ErrorAnalisis, string> = {
  no_es_comida: "No reconocí comida en el texto. Probá describirlo distinto.",
  cuota: "Se agotó la cuota gratis de la IA por ahora.",
  invalido: "No pude analizarlo. Probá de nuevo.",
  red: "No pude analizarlo. Probá de nuevo.",
};

/** Estado de un análisis con IA: pedir, errores y los ítems que pasan a revisión. */
export function useAnalisis(url: string) {
  const [cargando, setCargando] = useState(false);
  const [fallo, setFallo] = useState<Fallo>();
  // null = todavía no hay revisión; cada análisis nuevo remonta la revisión con sus ítems.
  const [revision, setRevision] = useState<{ n: number; items: ItemPropuesto[] } | null>(null);

  const analizar = async (body: BodyInit, headers?: HeadersInit) => {
    setCargando(true);
    setFallo(undefined);
    try {
      const res = await fetch(url, { method: "POST", body, headers });
      const json = await res.json().catch(() => ({}));
      if (res.ok) setRevision((r) => ({ n: (r?.n ?? 0) + 1, items: json.items }));
      else if (res.status === 400) setFallo({ tipo: "entrada", mensaje: json.error ?? "Datos inválidos" });
      else setFallo({ tipo: json.error in MENSAJES ? json.error : "red" });
    } catch {
      setFallo({ tipo: "red" });
    } finally {
      setCargando(false);
    }
  };

  return { analizar, cargando, fallo, setFallo, revision, setRevision };
}

type AvisoProps = { fallo: Fallo; buscarHref: string; noEsComida?: { mensaje: string; accion: React.ReactNode } };

export function AvisoError({ fallo, buscarHref, noEsComida }: AvisoProps) {
  const mensaje =
    fallo.tipo === "entrada" ? fallo.mensaje : fallo.tipo === "no_es_comida" && noEsComida ? noEsComida.mensaje : MENSAJES[fallo.tipo];
  return (
    <div role="alert" className="flex flex-col gap-3 rounded-control bg-error-soft px-4 py-3 text-sm text-error">
      <p>{mensaje}</p>
      {fallo.tipo === "no_es_comida" && noEsComida?.accion}
      {fallo.tipo !== "no_es_comida" && fallo.tipo !== "entrada" && (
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
  );
}

type RevisionProps = {
  revision: { n: number; items: ItemRevision[] };
  fecha: string;
  comida: Comida;
  fuente: Fuente;
  cantidadPorFoto?: boolean;
};

export function Revision({ revision, ...props }: RevisionProps) {
  return (
    <section aria-label="Revisión" className="flex flex-col gap-3">
      <h2 className="text-lg font-semibold">Revisá antes de guardar</h2>
      <RevisionItems key={revision.n} items={revision.items} {...props} />
    </section>
  );
}
