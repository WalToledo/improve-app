import { z } from "zod";
import { getAnalyzer } from "@/lib/ai";
import { requireSession } from "@/lib/auth";
import { responder } from "../respuesta";

const Body = z.object({ texto: z.string().trim().min(1).max(500) });

export async function POST(request: Request) {
  const { error } = await requireSession();
  if (error) return error;
  const body = Body.safeParse(await request.json().catch(() => null));
  if (!body.success) return Response.json({ error: "El texto tiene que tener entre 1 y 500 caracteres" }, { status: 400 });
  return responder(await (await getAnalyzer()).analizarTexto(body.data.texto));
}
