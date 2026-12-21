import { date, index, integer, numeric, pgEnum, pgTable, serial, text, timestamp, unique } from "drizzle-orm/pg-core";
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

export const comidaEnum = pgEnum("comida", ["desayuno", "almuerzo", "merienda", "cena", "snack"]);
export const fuenteEnum = pgEnum("fuente", ["foto", "texto", "off", "mis_alimentos"]);

// Valores por 100 g: los totales se calculan (gramos × valor100 / 100), así editar gramos nunca deja datos inconsistentes.
const valores100 = () => ({
  kcal100: num("kcal_100").notNull(),
  proteina100: num("proteina_100").notNull(),
  carbos100: num("carbos_100").notNull(),
  grasa100: num("grasa_100").notNull(),
});

export const registro = pgTable(
  "registro",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    fecha: date("fecha").notNull(),
    comida: comidaEnum("comida").notNull(),
    nombre: text("nombre").notNull(),
    gramos: num("gramos").notNull(),
    ...valores100(),
    fuente: fuenteEnum("fuente").notNull(),
    creadoEn: timestamp("creado_en").defaultNow().notNull(),
  },
  (t) => [index("registro_usuario_fecha").on(t.userId, t.fecha)],
);

export const alimentoPropio = pgTable(
  "alimento_propio",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    nombre: text("nombre").notNull(), // normalizado: minúsculas, sin espacios de más
    ...valores100(),
    gramosHabituales: num("gramos_habituales").notNull(),
    usos: integer("usos").notNull().default(1),
    ultimoUso: timestamp("ultimo_uso").defaultNow().notNull(),
  },
  (t) => [unique("alimento_propio_usuario_nombre").on(t.userId, t.nombre)],
);
