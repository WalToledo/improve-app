export const LADO_MAX = 1024;
export const TIPOS_IMAGEN = ["image/jpeg", "image/png", "image/webp"];
export const BYTES_MAX = 2 * 1024 * 1024;

/** Medidas para que el lado mayor quede en `max`, sin agrandar imágenes chicas. */
export function dimensionesReducidas(ancho: number, alto: number, max = LADO_MAX) {
  const escala = Math.min(1, max / Math.max(ancho, alto));
  return { ancho: Math.round(ancho * escala), alto: Math.round(alto * escala) };
}

/** Error legible si el archivo no sirve para analizar; `null` si está bien. */
export function validarImagen(archivo: unknown): string | null {
  if (!(archivo instanceof File) || archivo.size === 0) return "Falta la imagen";
  if (!TIPOS_IMAGEN.includes(archivo.type)) return "El archivo tiene que ser una imagen JPEG, PNG o WebP";
  if (archivo.size > BYTES_MAX) return "La imagen pesa más de 2 MB";
  return null;
}

export const FOTOS_MAX = 4;
export const DESCRIPCION_MAX = 500;

/** Valida el pedido de análisis de fotos (FormData: `imagen` repetido, `descripcion` opcional). */
export function validarFotos(imagenes: unknown[], descripcion: unknown): string | null {
  if (imagenes.length === 0) return "Falta la imagen";
  if (imagenes.length > FOTOS_MAX) return `Hasta ${FOTOS_MAX} fotos por análisis`;
  for (const i of imagenes) {
    const error = validarImagen(i);
    if (error) return error;
  }
  if (descripcion != null && (typeof descripcion !== "string" || descripcion.length > DESCRIPCION_MAX))
    return `La descripción tiene que tener hasta ${DESCRIPCION_MAX} caracteres`;
  return null;
}

/** Solo navegador: achica a lado mayor 1024 px y exporta JPEG 0,8. */
export async function comprimirImagen(archivo: File): Promise<Blob> {
  const url = URL.createObjectURL(archivo);
  try {
    // <img> aplica la orientación EXIF al dibujar (Safari 13.1+, Chrome 81+), así la foto no sale girada.
    const img = new Image();
    img.src = url;
    await img.decode();
    const { ancho, alto } = dimensionesReducidas(img.naturalWidth, img.naturalHeight);
    const canvas = document.createElement("canvas");
    canvas.width = ancho;
    canvas.height = alto;
    canvas.getContext("2d")!.drawImage(img, 0, 0, ancho, alto);
    const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, "image/jpeg", 0.8));
    if (!blob) throw new Error("no se pudo comprimir la imagen");
    return blob;
  } finally {
    URL.revokeObjectURL(url);
  }
}
