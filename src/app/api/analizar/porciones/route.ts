import { z } from "zod";
import { getAnalyzer } from "@/lib/ai";
import { requireSession } from "@/lib/auth";
import { validarFotos } from "@/lib/imagen";

const Alimentos = z
  .array(z.object({ nombre: z.string().trim().min(1).max(80), kcal100: z.number().nonnegative().max(1000) }))
  .min(1)
  .max(10);
const STATUS = { no_es_comida: 422, cuota: 429, invalido: 502, red: 502 } as const;

/** Fotos + alimentos ya elegidos → gramos de cada uno. Las imágenes se procesan en memoria y se descartan. */
export async function POST(request: Request) {
  const { error } = await requireSession();
  if (error) return error;
  const form = await request.formData().catch(() => null);
  const imagenes = form?.getAll("imagen") ?? [];
  const invalido = validarFotos(imagenes, null);
  if (invalido) return Response.json({ error: invalido }, { status: 400 });
  let crudo: unknown = null;
  try {
    crudo = JSON.parse(String(form?.get("alimentos") ?? ""));
  } catch {}
  const alimentos = Alimentos.safeParse(crudo);
  if (!alimentos.success) return Response.json({ error: "Elegí entre 1 y 10 alimentos" }, { status: 400 });

  const archivos = await Promise.all(
    (imagenes as File[]).map(async (f) => ({ data: Buffer.from(await f.arrayBuffer()), mimeType: f.type })),
  );
  const r = await (await getAnalyzer()).estimarGramos({ imagenes: archivos, alimentos: alimentos.data });
  if (!r.ok) return Response.json({ error: r.error }, { status: STATUS[r.error] });
  return Response.json({ gramos: r.gramos });
}
