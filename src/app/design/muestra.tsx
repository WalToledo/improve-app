"use client";

import { useState, type ReactNode } from "react";
import { BottomNav } from "@/components/ui/bottom-nav";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { KcalRing } from "@/components/ui/kcal-ring";
import { MacroBar } from "@/components/ui/macro-bar";
import { Segmented } from "@/components/ui/segmented";
import { Toast } from "@/components/ui/toast";

const comidas = [
  { value: "desayuno", label: "Desayuno" },
  { value: "almuerzo", label: "Almuerzo" },
  { value: "merienda", label: "Merienda" },
  { value: "cena", label: "Cena" },
] as const;

function Seccion({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-lg font-semibold">{titulo}</h2>
      {children}
    </section>
  );
}

export function Muestra() {
  const [comida, setComida] = useState<(typeof comidas)[number]["value"]>("almuerzo");
  const [toast, setToast] = useState<"error" | "ok" | null>(null);

  return (
    <main className="mx-auto flex w-full max-w-md flex-col gap-8 px-5 pt-6 pb-32">
      <header>
        <h1 className="text-3xl font-bold">Design system</h1>
        <p className="mt-1 text-muted">Todos los componentes y sus estados. Cambiá el tema del sistema para ver el modo oscuro.</p>
      </header>

      <Seccion titulo="Colores">
        <div className="grid grid-cols-4 gap-2 text-xs">
          {[
            ["bg-kcal", "Kcal"],
            ["bg-proteina", "Proteína"],
            ["bg-carbos", "Carbos"],
            ["bg-grasa", "Grasas"],
            ["bg-ok", "Listo"],
            ["bg-error", "Error"],
            ["bg-surface border border-line", "Superficie"],
            ["bg-surface-2", "Superficie 2"],
          ].map(([c, n]) => (
            <div key={n} className="flex flex-col gap-1">
              <div className={`h-12 rounded-control ${c}`} />
              <span className="text-muted">{n}</span>
            </div>
          ))}
        </div>
      </Seccion>

      <Seccion titulo="Tipografía">
        <p className="num text-6xl">1.840</p>
        <p className="text-3xl font-bold">Título de pantalla</p>
        <p className="text-lg font-semibold">Título de sección</p>
        <p>Texto normal: 2 empanadas de carne, 180 g.</p>
        <p className="text-sm text-muted">Texto secundario y ayudas.</p>
      </Seccion>

      <Seccion titulo="Anillo de kcal">
        <Card className="grid grid-cols-2 gap-4">
          <KcalRing consumidas={1240} meta={2000} />
          <KcalRing consumidas={2310} meta={2000} />
        </Card>
      </Seccion>

      <Seccion titulo="Macros">
        <Card className="flex flex-col gap-4">
          <MacroBar macro="proteina" consumido={96} meta={140} />
          <MacroBar macro="carbos" consumido={180} meta={210} />
          <MacroBar macro="grasa" consumido={61} meta={55} />
        </Card>
      </Seccion>

      <Seccion titulo="Botones">
        <div className="grid grid-cols-2 gap-3">
          <Button>Guardar</Button>
          <Button variant="secondary">Editar</Button>
          <Button variant="ghost">Cancelar</Button>
          <Button variant="danger">Borrar</Button>
          <Button loading>Guardando</Button>
          <Button disabled>Deshabilitado</Button>
        </div>
      </Seccion>

      <Seccion titulo="Campos">
        <Card className="flex flex-col gap-4">
          <Field label="Peso (kg)" inputMode="decimal" placeholder="78,5" hint="Con un decimal alcanza." />
          <Field label="Gramos" inputMode="numeric" defaultValue="-20" error="Los gramos tienen que ser mayores a 0." />
          <Segmented name="comida" label="Comida" options={[...comidas]} value={comida} onChange={setComida} />
        </Card>
      </Seccion>

      <Seccion titulo="Avisos">
        <div className="grid grid-cols-2 gap-3">
          <Button variant="secondary" onClick={() => setToast("ok")}>Aviso de éxito</Button>
          <Button variant="secondary" onClick={() => setToast("error")}>Aviso de error</Button>
        </div>
      </Seccion>

      {toast && (
        <Toast
          tipo={toast}
          mensaje={toast === "ok" ? "Comida guardada." : "Se agotó la cuota de la IA por hoy. Cargá la comida desde Buscar."}
          onClose={() => setToast(null)}
        />
      )}
      <BottomNav />
    </main>
  );
}
