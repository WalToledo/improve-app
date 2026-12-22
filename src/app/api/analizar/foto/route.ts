import { getAnalyzer } from "@/lib/ai";
import { requireSession } from "@/lib/auth";
import { validarFotos } from "@/lib/imagen";
import { responder } from "../respuesta";

// Las imágenes se procesan en memoria y se descartan: no se escriben en disco, DB ni Blob.
export async function POST(request: Request) {
  const { error } = await requireSession();
  if (error) return error;
  const form = await request.formData().catch(() => null);
  const imagenes = form?.getAll("imagen") ?? [];
  const descripcion = form?.get("descripcion") ?? null;
  const invalido = validarFotos(imagenes, descripcion);
  if (invalido) return Response.json({ error: invalido }, { status: 400 });
  const archivos = await Promise.all(
    (imagenes as File[]).map(async (f) => ({ data: Buffer.from(await f.arrayBuffer()), mimeType: f.type })),
  );
  const texto = (descripcion as string | null)?.trim() || undefined;
  return responder(await (await getAnalyzer()).analizarFotos({ imagenes: archivos, descripcion: texto }));
}
