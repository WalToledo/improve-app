import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { BottomNav } from "@/components/ui/bottom-nav";
import { Card } from "@/components/ui/card";
import { KcalRing } from "@/components/ui/kcal-ring";
import { MacroBar } from "@/components/ui/macro-bar";
import { getSession } from "@/lib/auth";
import { fechaDelDia, sumarDias } from "@/lib/fecha";
import { obtenerMetaActual } from "@/lib/meta";
import { obtenerRegistros } from "@/lib/registro";
import { COMIDAS, NOMBRE_COMIDA, totalesDia } from "@/lib/registro/calculo";
import { Flecha, ItemDelDia, SelectorFecha } from "./dia";

type Props = { searchParams: Promise<{ fecha?: string | string[] }> };

export default function Home({ searchParams }: Props) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-5 pt-6 pb-32">
      <Suspense>
        <Dia searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

const fmtTitulo = new Intl.DateTimeFormat("es-AR", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
const fmt = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 0 });

function titulo(fecha: string, hoy: string) {
  if (fecha === hoy) return "Hoy";
  if (fecha === sumarDias(hoy, -1)) return "Ayer";
  return fmtTitulo.format(new Date(`${fecha}T00:00:00Z`)).replace(".", "");
}

async function Dia({ searchParams }: Props) {
  const session = await getSession();
  if (!session) redirect("/login");
  const hoy = fechaDelDia();
  const pedida = (await searchParams).fecha;
  // Sin fecha, inválida o futura → hoy.
  const fecha = typeof pedida === "string" && /^\d{4}-\d{2}-\d{2}$/.test(pedida) && pedida <= hoy ? pedida : hoy;

  const [items, meta] = await Promise.all([obtenerRegistros(session.user.id, fecha), obtenerMetaActual(session.user.id)]);
  const total = totalesDia(items);
  const conFecha = (f: string) => (f === hoy ? "/" : `/?fecha=${f}`);

  return (
    <>
      <header className="flex items-center gap-3">
        <Flecha dir="anterior" href={conFecha(sumarDias(fecha, -1))} />
        <SelectorFecha fecha={fecha} hoy={hoy} titulo={titulo(fecha, hoy)} />
        <Flecha dir="siguiente" href={fecha < hoy ? conFecha(sumarDias(fecha, 1)) : undefined} />
      </header>

      <Card role="region" className="flex flex-col gap-5" aria-label="Resumen del día">
        {meta ? (
          <KcalRing consumidas={total.kcal} meta={meta.kcal} />
        ) : (
          <div className="flex flex-col gap-2 text-center">
            <p>
              <span className="num text-6xl leading-none">{fmt.format(total.kcal)}</span>{" "}
              <span className="text-muted">kcal</span>
            </p>
            <Link href="/perfil" className="pressable font-semibold text-brand">
              Completá tu perfil para ver tu meta
            </Link>
          </div>
        )}
        <div className="flex flex-col gap-4">
          <MacroBar macro="proteina" consumido={total.proteina} meta={meta?.proteina ?? 0} />
          <MacroBar macro="carbos" consumido={total.carbos} meta={meta?.carbos ?? 0} />
          <MacroBar macro="grasa" consumido={total.grasa} meta={meta?.grasa ?? 0} />
        </div>
      </Card>

      {COMIDAS.map((comida) => {
        const deComida = items.filter((i) => i.comida === comida);
        return (
          <section key={comida} aria-label={NOMBRE_COMIDA[comida]} className="flex flex-col gap-2">
            <div className="flex items-baseline justify-between">
              <h2 className="text-lg font-semibold">{NOMBRE_COMIDA[comida]}</h2>
              {deComida.length > 0 && (
                <span className="text-sm text-muted">
                  <span className="num text-base text-ink">{fmt.format(totalesDia(deComida).kcal)}</span> kcal
                </span>
              )}
            </div>
            <Card className="py-1">
              {deComida.length > 0 ? (
                <ul>
                  {deComida.map((i) => (
                    <ItemDelDia key={`${i.id}-${i.gramos}-${i.comida}`} item={i} />
                  ))}
                </ul>
              ) : (
                <Link
                  href={`/agregar?fecha=${fecha}&comida=${comida}`}
                  className="pressable block py-3 text-muted"
                >
                  + Agregar a {NOMBRE_COMIDA[comida].toLowerCase()}
                </Link>
              )}
            </Card>
          </section>
        );
      })}

      <BottomNav agregarHref={`/agregar?fecha=${fecha}`} />
    </>
  );
}
