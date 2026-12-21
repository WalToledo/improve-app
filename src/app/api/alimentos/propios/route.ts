import { requireSession } from "@/lib/auth";
import { buscarAlimentosPropios } from "@/lib/registro";

/** Mis alimentos que coinciden con `q` (vacío = los más usados). */
export async function GET(request: Request) {
  const { session, error } = await requireSession();
  if (error) return error;
  const q = (new URL(request.url).searchParams.get("q") ?? "").slice(0, 80);
  return Response.json({ items: await buscarAlimentosPropios(session.user.id, q) });
}
