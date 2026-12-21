"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { authClient } from "@/lib/auth/client";

export function FormRegistro() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);

  async function crear(form: FormData) {
    setCargando(true);
    setError("");
    const email = String(form.get("email"));
    const { error } = await authClient.signUp.email({
      email,
      password: String(form.get("password")),
      name: email,
    });
    setCargando(false);
    if (error) return setError(error.message ?? "No se pudo crear la cuenta");
    router.replace("/");
    router.refresh();
  }

  return (
    <form action={crear} className="flex flex-col gap-4">
      <Field label="Email" name="email" type="email" required autoComplete="email" autoCapitalize="none" />
      <Field
        label="Contraseña"
        name="password"
        type="password"
        required
        minLength={8}
        autoComplete="new-password"
        hint="Mínimo 8 caracteres."
      />
      {error && (
        <p role="alert" className="rounded-control bg-error-soft px-4 py-3 text-sm font-medium text-error">
          {error}
        </p>
      )}
      <Button loading={cargando} className="mt-2">
        Crear cuenta
      </Button>
    </form>
  );
}
