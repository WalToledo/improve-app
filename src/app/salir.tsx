"use client";

import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth/client";

export function BotonSalir() {
  const router = useRouter();
  return (
    <button
      onClick={async () => {
        await authClient.signOut();
        router.replace("/login");
        router.refresh();
      }}
      className="rounded-lg border border-zinc-300 px-4 py-2"
    >
      Salir
    </button>
  );
}
