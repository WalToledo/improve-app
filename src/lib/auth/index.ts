import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { count } from "drizzle-orm";
import { headers } from "next/headers";
import { db } from "@/db";
import * as schema from "@/db/schema";
import { registroPermitido, signupEnabled } from "./registro";

export async function hayUsuarios() {
  const [{ n }] = await db.select({ n: count() }).from(schema.user);
  return n > 0;
}

export const auth = betterAuth({
  database: drizzleAdapter(db, { provider: "pg", schema }),
  emailAndPassword: { enabled: true },
  session: { expiresIn: 60 * 60 * 24 * 90 }, // 90 días: la PWA queda logueada
  databaseHooks: {
    user: {
      create: {
        // Se aplica también a llamadas directas a la API, no solo a la UI.
        before: async (user) => {
          if (!registroPermitido(signupEnabled(), await hayUsuarios())) {
            throw new APIError("FORBIDDEN", { message: "Registro cerrado" });
          }
          return { data: user };
        },
      },
    },
  },
  plugins: [nextCookies()],
});

export const getSession = async () => auth.api.getSession({ headers: await headers() });

/** Para route handlers: devuelve la sesión o una Response 401. */
export async function requireSession() {
  const session = await getSession();
  if (!session) return { session: null, error: Response.json({ error: "no autorizado" }, { status: 401 }) } as const;
  return { session, error: null } as const;
}
