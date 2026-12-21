"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth/client";

export function FormRegistro() {
  const router = useRouter();
  const [error, setError] = useState("");

  async function crear(form: FormData) {
    setError("");
    const email = String(form.get("email"));
    const { error } = await authClient.signUp.email({
      email,
      password: String(form.get("password")),
      name: email,
    });
    if (error) return setError(error.message ?? "No se pudo crear la cuenta");
    router.replace("/");
    router.refresh();
  }

  return (
    <form action={crear} className="flex flex-col gap-3">
      <label className="flex flex-col gap-1 text-sm">
        Email
        <input name="email" type="email" required autoComplete="email" className="rounded-lg border border-zinc-300 p-3 text-base" />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        Contraseña (mínimo 8 caracteres)
        <input name="password" type="password" required minLength={8} autoComplete="new-password" className="rounded-lg border border-zinc-300 p-3 text-base" />
      </label>
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      <button className="rounded-lg bg-green-600 p-3 font-medium text-white">Crear cuenta</button>
    </form>
  );
}
