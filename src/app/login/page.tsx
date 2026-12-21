"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { authClient } from "@/lib/auth/client";

export default function LoginPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);

  async function entrar(form: FormData) {
    setCargando(true);
    setError("");
    const { error } = await authClient.signIn.email({
      email: String(form.get("email")),
      password: String(form.get("password")),
      rememberMe: true,
    });
    setCargando(false);
    if (error) return setError("Email o contraseña incorrectos");
    router.replace("/");
    router.refresh();
  }

  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-8 px-5 py-10">
      <header>
        <h1 className="num text-6xl text-brand">Improve</h1>
        <p className="mt-2 text-muted">Lo que comés, sin vueltas.</p>
      </header>
      <form action={entrar} className="flex flex-col gap-4">
        <Field label="Email" name="email" type="email" required autoComplete="email" autoCapitalize="none" />
        <Field label="Contraseña" name="password" type="password" required autoComplete="current-password" enterKeyHint="go" />
        {error && (
          <p role="alert" className="rounded-control bg-error-soft px-4 py-3 text-sm font-medium text-error">
            {error}
          </p>
        )}
        <Button loading={cargando} className="mt-2">
          Entrar
        </Button>
      </form>
    </main>
  );
}
