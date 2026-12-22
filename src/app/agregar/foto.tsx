"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { comprimirImagen, DESCRIPCION_MAX, FOTOS_MAX } from "@/lib/imagen";
import type { Comida } from "@/lib/registro/calculo";
import { AvisoError, Revision, useAnalisis } from "./analisis";
import { Microfono } from "./microfono";

type Props = { fecha: string; comida: Comida; buscarHref: string; textoHref: string };
type Foto = { blob: Blob; url: string };

/** Pestaña Foto: una o más fotos de la comida (+ qué tiene, escrito o dictado); la IA las convierte en ítems. */
export function CargaFoto({ fecha, comida, buscarHref, textoHref }: Props) {
  const idDescripcion = useId();
  const camara = useRef<HTMLInputElement>(null);
  const galeria = useRef<HTMLInputElement>(null);
  const [fotos, setFotos] = useState<Foto[]>([]);
  const [descripcion, setDescripcion] = useState("");
  const [comprimiendo, setComprimiendo] = useState(false);
  const { analizar, cargando, fallo, setFallo, revision, setRevision } = useAnalisis("/api/analizar/foto");

  // Liberar las URLs de las fotos que siguen en pantalla al salir.
  const vigentes = useRef(fotos);
  useEffect(() => {
    vigentes.current = fotos;
  }, [fotos]);
  useEffect(() => () => vigentes.current.forEach((f) => URL.revokeObjectURL(f.url)), []);

  const elegir = async (archivos: File[]) => {
    const lugar = FOTOS_MAX - fotos.length;
    if (!archivos.length || lugar <= 0) return;
    setComprimiendo(true);
    setFallo(undefined);
    setRevision(null);
    try {
      const nuevas = await Promise.all(
        archivos.slice(0, lugar).map(async (a) => {
          const blob = await comprimirImagen(a);
          return { blob, url: URL.createObjectURL(blob) };
        }),
      );
      setFotos((fs) => [...fs, ...nuevas]);
      if (archivos.length > lugar) setFallo({ tipo: "entrada", mensaje: `Van hasta ${FOTOS_MAX} fotos por análisis.` });
    } catch {
      setFallo({ tipo: "entrada", mensaje: "No pude abrir esa imagen. Probá con otra." });
    } finally {
      setComprimiendo(false);
    }
  };

  const quitar = (f: Foto) => {
    URL.revokeObjectURL(f.url);
    setFotos((fs) => fs.filter((x) => x !== f));
    setRevision(null);
  };

  // Vaciar el input: si no, elegir la misma foto de nuevo no dispara change.
  const alCambiar = (e: React.ChangeEvent<HTMLInputElement>) => {
    elegir(Array.from(e.target.files ?? []));
    e.target.value = "";
  };

  const enviar = () => {
    if (!fotos.length) return;
    const form = new FormData();
    fotos.forEach((f, i) => form.append("imagen", f.blob, `foto-${i + 1}.jpg`));
    if (descripcion.trim()) form.append("descripcion", descripcion.trim());
    analizar(form);
  };

  const lleno = fotos.length >= FOTOS_MAX;

  return (
    <div className="flex flex-col gap-6">
      {/* capture abre directo la cámara trasera; en iPhone eso oculta la galería, por eso hay dos inputs. */}
      <input ref={camara} type="file" accept="image/*" capture="environment" hidden onChange={alCambiar} />
      <input ref={galeria} type="file" accept="image/*" multiple hidden aria-label="Elegir de la galería" onChange={alCambiar} />

      <div className="flex flex-col gap-3">
        {fotos.length === 0 ? (
          <p className="rounded-card bg-surface p-5 text-muted">
            Sacale una foto al plato, mejor de arriba. Si hay varias cosas (el plato y el café), podés sumar hasta{" "}
            {FOTOS_MAX} fotos.
          </p>
        ) : (
          <ul aria-label="Fotos" className={`grid gap-3 ${fotos.length > 1 ? "grid-cols-2" : ""}`}>
            {fotos.map((f, i) => (
              <li key={f.url} className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element -- blob local, next/image no aplica */}
                <img
                  src={f.url}
                  alt={fotos.length > 1 ? `Foto a analizar ${i + 1}` : "Foto a analizar"}
                  className={`w-full rounded-card object-cover ${fotos.length > 1 ? "aspect-square" : "max-h-80"}`}
                />
                <button
                  type="button"
                  onClick={() => quitar(f)}
                  disabled={cargando}
                  aria-label={`Quitar foto ${i + 1}`}
                  className="pressable absolute top-2 right-2 flex size-9 items-center justify-center rounded-full bg-ink/70 text-bg"
                >
                  <svg viewBox="0 0 24 24" className="size-4" aria-hidden fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                    <path d="M6 6l12 12M18 6L6 18" />
                  </svg>
                </button>
              </li>
            ))}
          </ul>
        )}

        <div className="grid grid-cols-2 gap-3">
          <Button variant="secondary" loading={comprimiendo} disabled={cargando || lleno} onClick={() => camara.current?.click()}>
            {fotos.length ? "Sumar foto" : "Sacar foto"}
          </Button>
          <Button variant="secondary" disabled={cargando || comprimiendo || lleno} onClick={() => galeria.current?.click()}>
            Galería
          </Button>
        </div>

        {fotos.length > 0 && (
          <>
            <label htmlFor={idDescripcion} className="text-sm font-medium text-muted">
              Contame qué tiene (opcional)
            </label>
            <textarea
              id={idDescripcion}
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
              maxLength={DESCRIPCION_MAX}
              rows={3}
              placeholder="Ej: budín casero con avena, huevo y frutos rojos"
              className="rounded-control border border-line bg-surface px-4 py-3 text-ink outline-none placeholder:text-muted/70 focus:border-brand"
            />
            <Microfono
              onTexto={(t) => setDescripcion((v) => [v.trim(), t].filter(Boolean).join(" ").slice(0, DESCRIPCION_MAX))}
            />
          </>
        )}

        {fallo && (
          <AvisoError
            fallo={fallo}
            buscarHref={buscarHref}
            noEsComida={{
              mensaje: "No reconocí comida en la foto.",
              accion: (
                <Link href={textoHref} className="pressable self-start font-semibold underline">
                  Describirlo en texto
                </Link>
              ),
            }}
          />
        )}
        {fotos.length > 0 && (
          <Button variant={revision ? "secondary" : "primary"} loading={cargando} onClick={enviar}>
            {cargando ? "Analizando…" : fotos.length > 1 ? `Analizar ${fotos.length} fotos` : "Analizar"}
          </Button>
        )}
      </div>
      {revision && <Revision revision={revision} fecha={fecha} comida={comida} fuente="foto" />}
    </div>
  );
}
