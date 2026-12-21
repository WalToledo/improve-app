"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { comprimirImagen } from "@/lib/imagen";
import type { Comida } from "@/lib/registro/calculo";
import { AvisoError, Revision, useAnalisis } from "./analisis";

type Props = { fecha: string; comida: Comida; buscarHref: string; textoHref: string };

/** Pestaña Foto: sacás o elegís una foto, se comprime acá y la IA la convierte en ítems. */
export function CargaFoto({ fecha, comida, buscarHref, textoHref }: Props) {
  const camara = useRef<HTMLInputElement>(null);
  const galeria = useRef<HTMLInputElement>(null);
  const [foto, setFoto] = useState<{ blob: Blob; url: string } | null>(null);
  const [comprimiendo, setComprimiendo] = useState(false);
  const { analizar, cargando, fallo, setFallo, revision, setRevision } = useAnalisis("/api/analizar/foto");

  useEffect(() => () => {
    if (foto) URL.revokeObjectURL(foto.url);
  }, [foto]);

  const elegir = async (archivo?: File) => {
    if (!archivo) return;
    setComprimiendo(true);
    setFallo(undefined);
    setRevision(null);
    try {
      const blob = await comprimirImagen(archivo);
      setFoto({ blob, url: URL.createObjectURL(blob) });
    } catch {
      setFallo({ tipo: "entrada", mensaje: "No pude abrir esa imagen. Probá con otra." });
    } finally {
      setComprimiendo(false);
    }
  };

  // Vaciar el input: si no, elegir la misma foto de nuevo no dispara change.
  const alCambiar = (e: React.ChangeEvent<HTMLInputElement>) => {
    elegir(e.target.files?.[0]);
    e.target.value = "";
  };

  const enviar = () => {
    if (!foto) return;
    const form = new FormData();
    form.append("imagen", foto.blob, "foto.jpg");
    analizar(form);
  };

  const inputs = (
    <>
      {/* capture abre directo la cámara trasera; en iPhone eso oculta la galería, por eso hay dos inputs. */}
      <input ref={camara} type="file" accept="image/*" capture="environment" hidden onChange={alCambiar} />
      <input
        ref={galeria}
        type="file"
        accept="image/*"
        hidden
        aria-label="Elegir de la galería"
        onChange={alCambiar}
      />
    </>
  );

  return (
    <div className="flex flex-col gap-6">
      {inputs}
      <div className="flex flex-col gap-3">
        {foto ? (
          // eslint-disable-next-line @next/next/no-img-element -- blob local, next/image no aplica
          <img src={foto.url} alt="Foto a analizar" className="max-h-80 w-full rounded-card object-cover" />
        ) : (
          <p className="rounded-card bg-surface p-5 text-muted">
            Sacale una foto al plato. Mejor de arriba y con el plato entero a la vista.
          </p>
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
        {foto && (
          <Button variant={revision ? "secondary" : "primary"} loading={cargando} onClick={enviar}>
            {cargando ? "Analizando…" : "Analizar"}
          </Button>
        )}
        <div className="grid grid-cols-2 gap-3">
          <Button variant="secondary" loading={comprimiendo} disabled={cargando} onClick={() => camara.current?.click()}>
            {foto ? "Otra foto" : "Sacar foto"}
          </Button>
          <Button variant="secondary" disabled={cargando || comprimiendo} onClick={() => galeria.current?.click()}>
            Galería
          </Button>
        </div>
      </div>
      {revision && <Revision revision={revision} fecha={fecha} comida={comida} fuente="foto" />}
    </div>
  );
}
