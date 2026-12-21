import { z } from "zod";
import { getAnalyzer } from "@/lib/ai";
import type { ErrorAnalisis } from "@/lib/ai/types";
import { requireSession } from "@/lib/auth";

const Body = z.object({ texto: z.string().trim().min(1).max(500) });

const STATUS: Record<ErrorAnalisis, number> = { no_es_comida: 422, cuota: 429, invalido: 502, red: 502 };

export async function POST(request: Request) {
  const { error } = await requireSession();
  if (error) return error;
  const body = Body.safeParse(await request.json().catch(() => null));
  if (!body.success) return Response.json({ error: "El texto tiene que tener entre 1 y 500 caracteres" }, { status: 400 });

  const r = await (await getAnalyzer()).analizarTexto(body.data.texto);
  if (!r.ok) return Response.json({ error: r.error }, { status: STATUS[r.error] });
  return Response.json({ items: r.items });
}
