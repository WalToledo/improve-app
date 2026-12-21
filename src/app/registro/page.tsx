import { connection } from "next/server";
import { Suspense } from "react";
import { hayUsuarios } from "@/lib/auth";
import { registroPermitido, signupEnabled } from "@/lib/auth/registro";
import { FormRegistro } from "./form";

export default function RegistroPage() {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-8 px-5 py-10">
      <header>
        <h1 className="num text-6xl text-brand">Improve</h1>
        <p className="mt-2 text-muted">Creá tu cuenta. Es la única que va a tener la app.</p>
      </header>
      <Suspense>
        <Contenido />
      </Suspense>
    </main>
  );
}

async function Contenido() {
  await connection(); // el estado del registro se consulta en cada request
  const abierto = registroPermitido(signupEnabled(), await hayUsuarios());
  return abierto ? <FormRegistro /> : <p className="rounded-card bg-surface p-5 text-muted">El registro está cerrado.</p>;
}
