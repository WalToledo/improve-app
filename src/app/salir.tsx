"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth/client";

export function BotonSalir() {
  const router = useRouter();
  const [cargando, setCargando] = useState(false);
  return (
    <Button
      variant="secondary"
      loading={cargando}
      onClick={async () => {
        setCargando(true);
        await authClient.signOut();
        router.replace("/login");
        router.refresh();
      }}
    >
      Salir
    </Button>
  );
}
