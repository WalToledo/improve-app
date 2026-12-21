import { getAnalyzer } from "@/lib/ai";
import { requireSession } from "@/lib/auth";
import { validarImagen } from "@/lib/imagen";
import { responder } from "../respuesta";

// La imagen se procesa en memoria y se descarta: no se escribe en disco, DB ni Blob.
export async function POST(request: Request) {
  const { error } = await requireSession();
  if (error) return error;
  const form = await request.formData().catch(() => null);
  const imagen = form?.get("imagen");
  const invalida = validarImagen(imagen);
  if (invalida) return Response.json({ error: invalida }, { status: 400 });
  const archivo = imagen as File;
  const data = Buffer.from(await archivo.arrayBuffer());
  return responder(await (await getAnalyzer()).analizarImagen({ data, mimeType: archivo.type }));
}
