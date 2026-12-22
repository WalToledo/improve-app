// iPhone graba audio/mp4; Chrome y Firefox, audio/webm u ogg.
export const TIPOS_AUDIO = ["audio/mp4", "audio/webm", "audio/ogg", "audio/mpeg", "audio/aac", "audio/x-m4a", "audio/wav"];
export const BYTES_MAX_AUDIO = 3 * 1024 * 1024; // ~60 s de voz sobran

/** Tipo base del audio ("audio/webm;codecs=opus" → "audio/webm"). */
export const tipoBase = (tipo: string) => tipo.split(";")[0].trim().toLowerCase();

/** Error legible si el audio no sirve para transcribir; `null` si está bien. */
export function validarAudio(archivo: unknown): string | null {
  if (!(archivo instanceof File) || archivo.size === 0) return "Falta el audio";
  if (!TIPOS_AUDIO.includes(tipoBase(archivo.type))) return "Formato de audio no soportado";
  if (archivo.size > BYTES_MAX_AUDIO) return "El audio es muy largo";
  return null;
}
