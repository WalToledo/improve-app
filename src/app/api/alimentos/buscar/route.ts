import { z } from "zod";
import { requireSession } from "@/lib/auth";
import { buscarOff } from "@/lib/off";

const Q = z.string().trim().min(2).max(80);

export async function GET(request: Request) {
  const { error } = await requireSession();
  if (error) return error;
  const q = Q.safeParse(new URL(request.url).searchParams.get("q"));
  if (!q.success) return Response.json({ error: "La búsqueda tiene que tener entre 2 y 80 caracteres" }, { status: 400 });
  const { items, disponible } = await buscarOff(q.data);
  return Response.json({ items, offDisponible: disponible });
}
