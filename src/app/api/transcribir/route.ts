import { getAnalyzer } from "@/lib/ai";
import { requireSession } from "@/lib/auth";
import { tipoBase, validarAudio } from "@/lib/audio";

const STATUS = { no_es_comida: 422, cuota: 429, invalido: 502, red: 502 } as const;

// El audio se transcribe en memoria y se descarta.
export async function POST(request: Request) {
  const { error } = await requireSession();
  if (error) return error;
  const form = await request.formData().catch(() => null);
  const audio = form?.get("audio");
  const invalido = validarAudio(audio);
  if (invalido) return Response.json({ error: invalido }, { status: 400 });
  const archivo = audio as File;
  const r = await (await getAnalyzer()).transcribir({
    data: Buffer.from(await archivo.arrayBuffer()),
    mimeType: tipoBase(archivo.type),
  });
  if (!r.ok) return Response.json({ error: r.error }, { status: STATUS[r.error] });
  return Response.json({ texto: r.texto });
}
