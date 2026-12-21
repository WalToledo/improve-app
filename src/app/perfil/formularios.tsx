"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Segmented } from "@/components/ui/segmented";
import type { Actividad, DatosPerfil, Macros, Sexo } from "@/lib/meta/calculo";
import { guardarOverride, guardarPerfil, guardarPeso, type Estado } from "./acciones";

const actividades: { value: Actividad; label: string }[] = [
  { value: "sedentario", label: "Sedentario (poco o nada de ejercicio)" },
  { value: "ligero", label: "Ligero (1 a 3 días por semana)" },
  { value: "moderado", label: "Moderado (3 a 5 días por semana)" },
  { value: "activo", label: "Activo (6 a 7 días por semana)" },
  { value: "muy_activo", label: "Muy activo (trabajo físico o doble turno)" },
];

function Mensaje({ estado, ok }: { estado: Estado; ok: string }) {
  if (estado.error) return <p role="alert" className="text-sm text-error">{estado.error}</p>;
  if (estado.ok) return <p role="status" className="text-sm text-ok">{ok}</p>;
  return null;
}

export function FormPerfil({ perfil }: { perfil: DatosPerfil | null }) {
  const [estado, accion, pendiente] = useActionState(guardarPerfil, {});
  const [sexo, setSexo] = useState<Sexo>(perfil?.sexo ?? "hombre");
  const [ritmo, setRitmo] = useState(String(perfil?.ritmoKgSemana ?? 0.5));
  return (
    <form action={accion} className="flex flex-col gap-4">
      <Segmented
        name="sexo"
        label="Sexo"
        value={sexo}
        onChange={setSexo}
        options={[
          { value: "hombre", label: "Hombre" },
          { value: "mujer", label: "Mujer" },
        ]}
      />
      <Field label="Fecha de nacimiento" name="fechaNacimiento" type="date" required defaultValue={perfil?.fechaNacimiento} />
      <Field
        label="Altura (cm)"
        name="alturaCm"
        inputMode="numeric"
        required
        placeholder="175"
        defaultValue={perfil?.alturaCm}
      />
      <label className="flex flex-col gap-1.5">
        <span className="text-sm font-medium text-muted">Actividad</span>
        <select
          name="actividad"
          defaultValue={perfil?.actividad ?? "sedentario"}
          className="min-h-12 rounded-control border border-line bg-surface px-4 text-ink outline-none focus:border-brand"
        >
          {actividades.map((a) => (
            <option key={a.value} value={a.value}>
              {a.label}
            </option>
          ))}
        </select>
      </label>
      <Segmented
        name="ritmoKgSemana"
        label="Ritmo para bajar (por semana)"
        value={ritmo}
        onChange={setRitmo}
        options={[
          { value: "0.25", label: "0,25 kg" },
          { value: "0.5", label: "0,5 kg" },
          { value: "0.75", label: "0,75 kg" },
        ]}
      />
      <Mensaje estado={estado} ok="Datos guardados." />
      <Button loading={pendiente}>Guardar datos</Button>
    </form>
  );
}

export function FormPeso({ hoy }: { hoy: string }) {
  const [estado, accion, pendiente] = useActionState(guardarPeso, {});
  return (
    <form action={accion} className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-3">
        <Field label="Peso (kg)" name="kg" inputMode="decimal" required placeholder="78,5" />
        <Field label="Fecha" name="fecha" type="date" required defaultValue={hoy} max={hoy} />
      </div>
      <Mensaje estado={estado} ok="Peso registrado." />
      <Button loading={pendiente}>Registrar peso</Button>
    </form>
  );
}

export function FormOverride({ perfil, calculado }: { perfil: DatosPerfil; calculado: Macros }) {
  const [estado, accion, pendiente] = useActionState(guardarOverride, {});
  const campos = [
    ["overrideKcal", "Kcal", calculado.kcal, perfil.overrideKcal],
    ["overrideProteina", "Proteína (g)", calculado.proteina, perfil.overrideProteina],
    ["overrideCarbos", "Carbos (g)", calculado.carbos, perfil.overrideCarbos],
    ["overrideGrasa", "Grasas (g)", calculado.grasa, perfil.overrideGrasa],
  ] as const;
  const hayAjustes = campos.some(([, , , v]) => v != null);
  return (
    <details open={hayAjustes} className="group">
      <summary className="pressable cursor-pointer text-sm font-semibold text-brand">Ajustar a mano</summary>
      {/* key: al volver al cálculo, los inputs se vacían con los valores nuevos del servidor. */}
      <form key={campos.map((c) => c[3]).join()} action={accion} className="mt-4 flex flex-col gap-4">
        <p className="text-sm text-muted">Dejá vacío lo que quieras que siga calculando la app.</p>
        <div className="grid grid-cols-2 gap-3">
          {campos.map(([name, label, calc, valor]) => (
            <Field key={name} label={label} name={name} inputMode="decimal" placeholder={String(calc)} defaultValue={valor ?? ""} />
          ))}
        </div>
        <Mensaje estado={estado} ok="Meta actualizada." />
        <div className="grid grid-cols-2 gap-3">
          <Button variant="secondary" name="accion" value="limpiar" disabled={pendiente || !hayAjustes}>
            Volver al cálculo
          </Button>
          <Button loading={pendiente}>Guardar ajustes</Button>
        </div>
      </form>
    </details>
  );
}
