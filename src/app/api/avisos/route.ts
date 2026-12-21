import { procesarAvisos } from "@/lib/avisos";

// La llama Vercel Schedules cada 15 min (vercel.json). Ruta pública: la protege CRON_SECRET.
export async function GET(request: Request) {
  const secreto = process.env.CRON_SECRET;
  if (!secreto || request.headers.get("authorization") !== `Bearer ${secreto}`) {
    return Response.json({ error: "no autorizado" }, { status: 401 });
  }
  const enviados = await procesarAvisos();
  return Response.json({ enviados: enviados.length });
}
