import { connection } from "next/server";
import { Suspense } from "react";
import { hayUsuarios } from "@/lib/auth";
import { registroPermitido, signupEnabled } from "@/lib/auth/registro";
import { FormRegistro } from "./form";

export default function RegistroPage() {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 p-6">
      <h1 className="text-center text-3xl font-semibold">Crear cuenta</h1>
      <Suspense>
        <Contenido />
      </Suspense>
    </main>
  );
}

async function Contenido() {
  await connection(); // el estado del registro se consulta en cada request
  const abierto = registroPermitido(signupEnabled(), await hayUsuarios());
  return abierto ? <FormRegistro /> : <p className="text-center text-zinc-600">El registro está cerrado.</p>;
}
