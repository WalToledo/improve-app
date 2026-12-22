import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getSession } from "@/lib/auth";
import { fechaDelDia } from "@/lib/fecha";
import { CargaEjercicio } from "./carga";

type Props = { searchParams: Promise<{ fecha?: string }> };

export default function EjercicioPage({ searchParams }: Props) {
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
  return (
    <>
      <header className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Ejercicio</h1>
        <Link href={fecha === hoy ? "/" : `/?fecha=${fecha}`} className="pressable font-semibold text-brand">
          Cancelar
        </Link>
      </header>
      <p className="text-muted">
        Solo lo extra: tu rutina habitual ya está contada en tu meta. Se suma la mitad de lo que quemaste.
      </p>
      <CargaEjercicio fecha={fecha} />
    </>
  );
}
