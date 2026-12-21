import { date, integer, numeric, pgEnum, pgTable, serial, text, unique } from "drizzle-orm/pg-core";
import { user } from "./auth-schema";

// Tablas de Better Auth (generadas con `npx auth generate`).
export * from "./auth-schema";

export const sexoEnum = pgEnum("sexo", ["hombre", "mujer"]);
export const actividadEnum = pgEnum("actividad", ["sedentario", "ligero", "moderado", "activo", "muy_activo"]);

const num = (nombre: string) => numeric(nombre, { mode: "number" });

export const perfil = pgTable("perfil", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  sexo: sexoEnum("sexo").notNull(),
  fechaNacimiento: date("fecha_nacimiento").notNull(),
  alturaCm: integer("altura_cm").notNull(),
  actividad: actividadEnum("actividad").notNull(),
  ritmoKgSemana: num("ritmo_kg_semana").notNull(),
  overrideKcal: num("override_kcal"),
  overrideProteina: num("override_proteina"),
  overrideCarbos: num("override_carbos"),
  overrideGrasa: num("override_grasa"),
});

export const peso = pgTable(
  "peso",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    fecha: date("fecha").notNull(),
    kg: num("kg").notNull(),
  },
  (t) => [unique("peso_usuario_fecha").on(t.userId, t.fecha)],
);
