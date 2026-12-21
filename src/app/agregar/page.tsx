import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getSession } from "@/lib/auth";
import { fechaDelDia, horaDelDia } from "@/lib/fecha";
import { COMIDAS, comidaSugerida, type Comida } from "@/lib/registro/calculo";
import { CargaBuscar } from "./buscar";
import { CargaFoto } from "./foto";
import { CargaTexto } from "./texto";

type Pestania = "foto" | "texto" | "buscar";
type Props = { searchParams: Promise<{ fecha?: string; comida?: string; via?: string }> };

const PESTANIAS: { value: Pestania; label: string }[] = [
  { value: "foto", label: "Foto" },
  { value: "texto", label: "Texto" },
  { value: "buscar", label: "Buscar" },
];

export default function AgregarPage({ searchParams }: Props) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-5 pt-6 pb-10">
      <Suspense>
        <Contenido searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Contenido({ searchParams }: Props) {
  const session = await getSession();
  if (!session) redirect("/login");
  const hoy = fechaDelDia();
  const p = await searchParams;
  const fecha = p.fecha && /^\d{4}-\d{2}-\d{2}$/.test(p.fecha) && p.fecha <= hoy ? p.fecha : hoy;
  const comida: Comida = COMIDAS.includes(p.comida as Comida) ? (p.comida as Comida) : comidaSugerida(horaDelDia());
  const via: Pestania = PESTANIAS.some((t) => t.value === p.via) ? (p.via as Pestania) : "texto";
  const href = (v: Pestania) => `/agregar?fecha=${fecha}&comida=${comida}&via=${v}`;

  return (
    <>
      <header className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Agregar</h1>
        <Link href={fecha === hoy ? "/" : `/?fecha=${fecha}`} className="pressable font-semibold text-brand">
          Cancelar
        </Link>
      </header>

      <nav aria-label="Cómo cargar" className="flex rounded-control bg-surface-2 p-1">
        {PESTANIAS.map((t) => (
          <Link
            key={t.value}
            href={href(t.value)}
            replace
            aria-current={via === t.value ? "page" : undefined}
            className="pressable flex min-h-11 flex-1 items-center justify-center rounded-[0.625rem] text-sm font-semibold text-muted aria-[current=page]:bg-surface aria-[current=page]:text-ink"
          >
            {t.label}
          </Link>
        ))}
      </nav>

      {via === "texto" ? (
        <CargaTexto key={`${fecha}-${comida}`} fecha={fecha} comida={comida} buscarHref={href("buscar")} />
      ) : via === "foto" ? (
        <CargaFoto key={`${fecha}-${comida}`} fecha={fecha} comida={comida} buscarHref={href("buscar")} textoHref={href("texto")} />
      ) : (
        <CargaBuscar key={`${fecha}-${comida}`} fecha={fecha} comida={comida} />
      )}
    </>
  );
}
