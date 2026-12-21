import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getSession } from "@/lib/auth";
import { BotonSalir } from "./salir";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="text-3xl font-semibold">Improve</h1>
      <Suspense>
        <Saludo />
      </Suspense>
    </main>
  );
}

async function Saludo() {
  const session = await getSession();
  if (!session) redirect("/login");
  return (
    <>
      <p className="text-zinc-600">Hola, {session.user.email}</p>
      {/* Temporal: el botón Salir pasa a Perfil en la spec 003. */}
      <BotonSalir />
    </>
  );
}
