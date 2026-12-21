import { redirect } from "next/navigation";
import { Suspense } from "react";
import { BottomNav } from "@/components/ui/bottom-nav";
import { Card } from "@/components/ui/card";
import { getSession } from "@/lib/auth";
import { BotonSalir } from "./salir";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-5 pt-6 pb-32">
      <h1 className="text-3xl font-bold">Hoy</h1>
      <Suspense>
        <Saludo />
      </Suspense>
      <BottomNav />
    </main>
  );
}

async function Saludo() {
  const session = await getSession();
  if (!session) redirect("/login");
  return (
    <Card className="flex flex-col gap-4">
      <p className="text-muted">Hola, {session.user.email}</p>
      <p>Todavía no cargaste nada hoy. Tocá el botón de abajo para sumar tu primera comida.</p>
      {/* Temporal: el botón Salir pasa a Perfil en la spec 003. */}
      <BotonSalir />
    </Card>
  );
}
