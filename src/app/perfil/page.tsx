import { redirect } from "next/navigation";
import { Suspense } from "react";
import { BottomNav } from "@/components/ui/bottom-nav";
import { Card } from "@/components/ui/card";
import { getSession } from "@/lib/auth";
import { fechaDelDia } from "@/lib/fecha";
import { obtenerAvisos } from "@/lib/avisos";
import { obtenerPerfil, obtenerPesos } from "@/lib/meta";
import { calcularMeta } from "@/lib/meta/calculo";
import { BotonSalir } from "../salir";
import { Avisos } from "./avisos";
import { FormOverride, FormPerfil, FormPeso } from "./formularios";

export default function PerfilPage() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-5 pt-6 pb-32">
      <h1 className="text-3xl font-bold">Perfil</h1>
      <Suspense>
        <Contenido />
      </Suspense>
      <BottomNav />
    </main>
  );
}

const fmtFecha = new Intl.DateTimeFormat("es-AR", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const fmtKg = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 1 });

async function Contenido() {
  const session = await getSession();
  if (!session) redirect("/login");
  const hoy = fechaDelDia();
  const [perfil, pesos, avisos] = await Promise.all([
    obtenerPerfil(session.user.id),
    obtenerPesos(session.user.id),
    obtenerAvisos(session.user.id),
  ]);
  const meta = perfil && pesos[0] ? calcularMeta(perfil, pesos[0].kg, hoy) : null;

  return (
    <>
      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Tu meta diaria</h2>
        {meta && perfil ? (
          <Card className="flex flex-col gap-5">
            <div>
              <p className="num text-6xl leading-none text-brand">{meta.kcal.toLocaleString("es-AR")}</p>
              <p className="mt-1 text-muted">kcal por día{perfil.overrideKcal != null && " · ajustado a mano"}</p>
            </div>
            <dl className="grid grid-cols-3 gap-3">
              {(
                [
                  ["Proteína", meta.proteina, "bg-proteina"],
                  ["Carbos", meta.carbos, "bg-carbos"],
                  ["Grasas", meta.grasa, "bg-grasa"],
                ] as const
              ).map(([nombre, g, color]) => (
                <div key={nombre} className="flex flex-col gap-1 rounded-control bg-surface-2 p-3">
                  <dt className="flex items-center gap-1.5 text-sm text-muted">
                    <span aria-hidden className={`size-2.5 rounded-full ${color}`} />
                    {nombre}
                  </dt>
                  <dd className="num text-2xl">{g} g</dd>
                </div>
              ))}
            </dl>
            {meta.pisoAplicado && (
              <p className="rounded-control bg-error-soft px-4 py-3 text-sm text-error">
                Tu ritmo pedía menos de {perfil.sexo === "hombre" ? "1.500" : "1.200"} kcal, así que la meta quedó en ese
                mínimo de seguridad.
              </p>
            )}
            <FormOverride perfil={perfil} calculado={meta.calculado} />
          </Card>
        ) : (
          <Card>
            <p>Completá tus datos y registrá tu peso para calcular tu meta.</p>
          </Card>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Tus datos</h2>
        <Card>
          <FormPerfil perfil={perfil} />
        </Card>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Peso</h2>
        <Card className="flex flex-col gap-5">
          <FormPeso hoy={hoy} />
          {pesos.length > 0 && (
            <ul aria-label="Historial de peso" className="flex flex-col">
              {pesos.map((p) => (
                <li key={p.id} className="flex justify-between border-t border-line py-3 first:border-t-0">
                  <span className="text-muted">{fmtFecha.format(new Date(p.fecha))}</span>
                  <span className="num text-lg">{fmtKg.format(p.kg)} kg</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Avisos</h2>
        <Card>
          <Avisos avisos={avisos} />
        </Card>
      </section>

      <BotonSalir />
    </>
  );
}
