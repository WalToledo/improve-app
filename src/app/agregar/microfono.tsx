"use client";

import { useEffect, useRef, useState } from "react";

const SEGUNDOS_MAX = 60;
type Estado = "listo" | "grabando" | "transcribiendo";

const MENSAJES: Record<string, string> = {
  no_es_comida: "No te escuché bien. Probá de nuevo, más cerca del teléfono.",
  cuota: "Se agotó la cuota gratis de la IA por ahora. Escribilo a mano.",
};

/** Botón de micrófono: graba hasta 60 s, transcribe con la IA y entrega el texto. Si no hay MediaRecorder no se muestra. */
export function Microfono({ onTexto }: { onTexto: (texto: string) => void }) {
  const [soportado, setSoportado] = useState(false);
  const [estado, setEstado] = useState<Estado>("listo");
  const [segundos, setSegundos] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const grabador = useRef<MediaRecorder | null>(null);

  useEffect(() => {
    queueMicrotask(() => setSoportado(typeof MediaRecorder !== "undefined" && !!navigator.mediaDevices?.getUserMedia));
  }, []);

  useEffect(() => {
    if (estado !== "grabando") return;
    const t = setInterval(() => setSegundos((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [estado]);

  useEffect(() => {
    if (segundos >= SEGUNDOS_MAX && grabador.current?.state === "recording") grabador.current.stop();
  }, [segundos]);

  useEffect(() => () => grabador.current?.stream.getTracks().forEach((t) => t.stop()), []);

  if (!soportado) return null;

  const transcribir = async (audio: Blob) => {
    setEstado("transcribiendo");
    const form = new FormData();
    form.append("audio", audio, "voz");
    try {
      const res = await fetch("/api/transcribir", { method: "POST", body: form });
      const json = await res.json().catch(() => ({}));
      if (res.ok) onTexto(json.texto);
      else setError(MENSAJES[json.error] ?? (res.status === 400 ? json.error : "No pude pasarlo a texto. Probá de nuevo."));
    } catch {
      setError("No pude pasarlo a texto. Probá de nuevo.");
    } finally {
      setEstado("listo");
    }
  };

  const empezar = async () => {
    setError(null);
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      setError("Necesito permiso para usar el micrófono. Podés escribirlo igual.");
      return;
    }
    const tipo = ["audio/mp4", "audio/webm"].find((t) => MediaRecorder.isTypeSupported(t));
    const rec = new MediaRecorder(stream, tipo ? { mimeType: tipo } : undefined);
    const partes: Blob[] = [];
    rec.ondataavailable = (e) => e.data.size && partes.push(e.data);
    rec.onstop = () => {
      stream.getTracks().forEach((t) => t.stop());
      transcribir(new Blob(partes, { type: rec.mimeType }));
    };
    grabador.current = rec;
    rec.start();
    setSegundos(0);
    setEstado("grabando");
  };

  const grabando = estado === "grabando";
  const minutos = `${Math.floor(segundos / 60)}:${String(segundos % 60).padStart(2, "0")}`;

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={grabando ? () => grabador.current?.stop() : empezar}
          disabled={estado === "transcribiendo"}
          aria-label={grabando ? "Terminar de grabar" : "Contarlo con la voz"}
          aria-pressed={grabando}
          className={`pressable relative flex size-14 shrink-0 items-center justify-center rounded-full disabled:opacity-50 ${
            grabando ? "bg-error text-bg" : "bg-brand text-brand-ink"
          }`}
        >
          {grabando && <span aria-hidden className="absolute inset-0 rounded-full bg-error/40 motion-safe:animate-ping" />}
          <svg viewBox="0 0 24 24" className="relative size-6" aria-hidden fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            {grabando ? (
              <rect x="7" y="7" width="10" height="10" rx="2.5" fill="currentColor" stroke="none" />
            ) : (
              <>
                <rect x="9" y="3" width="6" height="11" rx="3" />
                <path d="M5.5 11a6.5 6.5 0 0 0 13 0" />
                <path d="M12 17.5V21" />
              </>
            )}
          </svg>
        </button>
        <p className="text-sm text-muted" aria-live="polite">
          {estado === "listo" && "Contalo con la voz"}
          {grabando && (
            <>
              <span className="num text-base text-ink">{minutos}</span> · tocá para terminar
            </>
          )}
          {estado === "transcribiendo" && "Escribiendo lo que dijiste…"}
        </p>
      </div>
      {error && (
        <p role="alert" className="text-sm text-error">
          {error}
        </p>
      )}
    </div>
  );
}
