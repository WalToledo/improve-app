"use client";

import { useEffect } from "react";

type Props = { tipo: "error" | "ok"; mensaje: string; onClose: () => void; duracion?: number };

/** Aviso flotante sobre la navegación. Se cierra solo; el padre decide cuándo mostrarlo. */
export function Toast({ tipo, mensaje, onClose, duracion = 4000 }: Props) {
  useEffect(() => {
    const t = setTimeout(onClose, duracion);
    return () => clearTimeout(t);
  }, [onClose, duracion]);
  return (
    <div
      role={tipo === "error" ? "alert" : "status"}
      className={`fixed inset-x-4 bottom-[calc(6rem+env(safe-area-inset-bottom,0px))] mx-auto flex max-w-md items-start gap-3 rounded-control px-4 py-3 text-sm font-medium shadow-lg ${
        tipo === "error" ? "bg-error-soft text-error" : "bg-ink text-bg"
      }`}
    >
      <span className="flex-1">{mensaje}</span>
      <button onClick={onClose} aria-label="Cerrar aviso" className="pressable -m-2 p-2 opacity-70">
        ✕
      </button>
    </div>
  );
}
