import { z } from "zod";
import { getAnalyzer } from "@/lib/ai";
import { requireSession } from "@/lib/auth";
import { kcalEjercicio } from "@/lib/ejercicio/calculo";
import { obtenerPesos } from "@/lib/meta";

const Body = z.object({ texto: z.string().trim().min(1).max(500) });
const STATUS = { no_es_comida: 422, cuota: 429, invalido: 502, red: 502 } as const;

/** Texto → ejercicios propuestos con kcal = MET × último peso × horas. */
export async function POST(request: Request) {
  const { session, error } = await requireSession();
  if (error) return error;
  const body = Body.safeParse(await request.json().catch(() => null));
  if (!body.success) return Response.json({ error: "El texto tiene que tener entre 1 y 500 caracteres" }, { status: 400 });
  const [r, [peso]] = await Promise.all([
    (await getAnalyzer()).analizarEjercicio(body.data.texto),
    obtenerPesos(session.user.id, 1),
  ]);
  if (!r.ok) return Response.json({ error: r.error }, { status: STATUS[r.error] });
  if (!peso) return Response.json({ error: "Registrá tu peso en Perfil para calcular las calorías." }, { status: 400 });
  return Response.json({
    kg: peso.kg,
    items: r.ejercicios.map((e) => {
      const minutos = Math.round(e.minutos);
      return { nombre: e.actividad, minutos, met: e.met, kcal: kcalEjercicio(e.met, peso.kg, minutos) };
    }),
  });
}
