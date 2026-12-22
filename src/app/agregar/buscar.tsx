"use client";

import { useEffect, useState } from "react";
import type { ItemRevision } from "@/components/revision-items";
import { Button } from "@/components/ui/button";
import type { ItemOff } from "@/lib/off";
import { marcarFavorito } from "@/lib/registro/acciones";
import type { Comida } from "@/lib/registro/calculo";
import { Revision } from "./analisis";

type Resultado = ItemRevision & {
  clave: string;
  incompleto?: boolean;
  id?: number;
  favorito?: boolean;
};
/** Última respuesta de OFF y para qué búsqueda era: si `q` cambió, se está cargando. */
type Off = { q: string; disponible: boolean; items: Resultado[] };

const fmt = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 0 });

/** Espera `ms` sin cambios antes de devolver el valor nuevo. */
function useDebounce<T>(valor: T, ms: number) {
  const [v, setV] = useState(valor);
  useEffect(() => {
    const t = setTimeout(() => setV(valor), ms);
    return () => clearTimeout(t);
  }, [valor, ms]);
  return v;
}

type Props = { fecha: string; comida: Comida };

/** Pestaña Buscar: Mis alimentos primero y productos de Open Food Facts; se eligen varios y pasan a la revisión. */
export function CargaBuscar({ fecha, comida }: Props) {
  const [texto, setTexto] = useState("");
  const q = useDebounce(texto.trim(), 400);
  const [propios, setPropios] = useState<Resultado[]>([]);
  const [off, setOff] = useState<Off>({ q: "", disponible: true, items: [] });
  const estadoOff =
    q.length < 2
      ? "inactivo"
      : off.q !== q
        ? "cargando"
        : off.disponible
          ? "listo"
          : "caido";
  const [elegidos, setElegidos] = useState<Map<string, Resultado>>(new Map());
  const [revision, setRevision] = useState<{
    n: number;
    items: ItemRevision[];
  } | null>(null);

  useEffect(() => {
    const ctrl = new AbortController();
    fetch(`/api/alimentos/propios?q=${encodeURIComponent(q)}`, {
      signal: ctrl.signal,
    })
      .then((r) => r.json())
      .then(
        (j: { items: (ItemRevision & { id: number; favorito: boolean })[] }) =>
          setPropios(
            j.items.map((i) => ({
              ...i,
              clave: `propio-${i.id}`,
              fuente: "mis_alimentos",
            })),
          ),
      )
      .catch(() => {});
    return () => ctrl.abort();
  }, [q]);

  useEffect(() => {
    if (q.length < 2) return;
    const ctrl = new AbortController();
    fetch(`/api/alimentos/buscar?q=${encodeURIComponent(q)}`, {
      signal: ctrl.signal,
    })
      .then((r) => r.json())
      .then((j: { items: ItemOff[]; offDisponible: boolean }) =>
        setOff({
          q,
          disponible: j.offDisponible,
          items: j.items.map((i, n) => ({
            ...i,
            clave: `off-${q}-${n}`,
            fuente: "off",
          })),
        }),
      )
      .catch(
        (e) =>
          (e as Error).name !== "AbortError" &&
          setOff({ q, disponible: false, items: [] }),
      );
    return () => ctrl.abort();
  }, [q]);

  const alternar = (r: Resultado) =>
    setElegidos((m) => {
      const n = new Map(m);
      if (n.has(r.clave)) n.delete(r.clave);
      else n.set(r.clave, r);
      return n;
    });

  const alternarFavorito = (r: Resultado) => {
    const favorito = !r.favorito;
    const poner = (f: boolean) =>
      setPropios((ps) =>
        ps.map((p) => (p.clave === r.clave ? { ...p, favorito: f } : p)),
      );
    poner(favorito);
    marcarFavorito(r.id!, favorito)
      .then((res) => !res.ok && poner(!favorito))
      .catch(() => poner(!favorito));
  };

  if (revision)
    return (
      <div className="flex flex-col gap-4">
        <Button
          variant="ghost"
          className="self-start px-0"
          onClick={() => setRevision(null)}
        >
          ← Volver a buscar
        </Button>
        {/* Lo agregado a mano en esta revisión no viene de ninguna búsqueda: queda como texto. */}
        <Revision
          revision={revision}
          fecha={fecha}
          comida={comida}
          fuente="texto"
        />
      </div>
    );

  const lista = (titulo: string, items: Resultado[], vacio?: string) => (
    <section aria-label={titulo} className="flex flex-col gap-2">
      <h2 className="text-lg font-semibold">{titulo}</h2>
      {items.length > 0 ? (
        <ul className="rounded-card bg-surface px-5 py-1">
          {items.map((r) => (
            <li
              key={r.clave}
              className="flex items-center gap-1 border-t border-line first:border-t-0"
            >
              <label className="pressable flex min-w-0 flex-1 cursor-pointer items-center gap-3 py-3">
                <input
                  type="checkbox"
                  checked={elegidos.has(r.clave)}
                  onChange={() => alternar(r)}
                  className="size-5 shrink-0 accent-(--c-brand)"
                />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="first-letter:uppercase">{r.nombre}</span>
                  {r.incompleto && (
                    <span className="text-xs text-muted">Dato incompleto</span>
                  )}
                </span>
                <span className="shrink-0 text-sm text-muted">
                  <span className="num text-base text-ink">
                    {fmt.format(r.kcal100)}
                  </span>{" "}
                  kcal/100 g
                </span>
              </label>
              {r.id != null && (
                <button
                  type="button"
                  onClick={() => alternarFavorito(r)}
                  aria-pressed={!!r.favorito}
                  aria-label={
                    r.favorito
                      ? `Quitar ${r.nombre} de favoritos`
                      : `Agregar ${r.nombre} a favoritos`
                  }
                  className={`pressable -mr-2 flex size-11 shrink-0 items-center justify-center ${r.favorito ? "text-brand" : "text-muted"}`}
                >
                  <svg
                    viewBox="0 0 24 24"
                    className="size-6"
                    aria-hidden
                    fill={r.favorito ? "currentColor" : "none"}
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinejoin="round"
                  >
                    <path d="M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2z" />
                  </svg>
                </button>
              )}
            </li>
          ))}
        </ul>
      ) : (
        vacio && (
          <p className="rounded-card bg-surface p-5 text-muted">{vacio}</p>
        )
      )}
    </section>
  );

  return (
    <div className="flex flex-col gap-6 pb-20">
      <label className="flex flex-col gap-1.5">
        <span className="text-sm font-medium text-muted">Buscar alimento</span>
        <input
          type="search"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          maxLength={80}
          placeholder="Ej: dulce de leche, yogur, galletitas"
          className="min-h-12 rounded-control border border-line bg-surface px-4 text-ink outline-none placeholder:text-muted/70 focus:border-brand"
        />
      </label>

      {/* Sin búsqueda: Favoritos arriba y el resto debajo; buscando, todo junto con los favoritos primero. */}
      {!q &&
        propios.some((p) => p.favorito) &&
        lista(
          "Favoritos",
          propios.filter((p) => p.favorito),
        )}
      {(q || !propios.length || propios.some((p) => !p.favorito)) &&
        lista(
          "Mis alimentos",
          q ? propios : propios.filter((p) => !p.favorito),
          q
            ? "No hay coincidencias en tus alimentos."
            : propios.length
              ? undefined
              : "Lo que guardes va a aparecer acá.",
        )}

      {estadoOff !== "inactivo" &&
        lista(
          "Open Food Facts",
          estadoOff === "listo" ? off.items : [],
          estadoOff === "cargando"
            ? "Buscando…"
            : estadoOff === "caido"
              ? "Open Food Facts no está disponible ahora."
              : "No encontré productos con ese nombre.",
        )}

      {elegidos.size > 0 && (
        <div className="fixed inset-x-0 bottom-0 border-t border-line bg-bg/95 px-5 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))] backdrop-blur">
          <Button
            className="mx-auto w-full max-w-md"
            onClick={() =>
              setRevision({ n: Date.now(), items: [...elegidos.values()] })
            }
          >
            Revisar ({elegidos.size})
          </Button>
        </div>
      )}
    </div>
  );
}
