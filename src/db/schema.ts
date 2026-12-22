import {
  boolean,
  date,
  index,
  integer,
  numeric,
  pgEnum,
  pgTable,
  primaryKey,
  serial,
  text,
  timestamp,
  unique,
} from "drizzle-orm/pg-core";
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
    favorito: boolean("favorito").notNull().default(false),
    receta: boolean("receta").notNull().default(false),
    ultimoUso: timestamp("ultimo_uso").defaultNow().notNull(),
  },
  (t) => [unique("alimento_propio_usuario_nombre").on(t.userId, t.nombre)],
);

export const tipoAvisoEnum = pgEnum("tipo_aviso", ["desayuno", "almuerzo", "merienda", "cena", "peso", "resumen"]);

/** Preferencias de cada aviso; si falta la fila se usan los valores por defecto. */
export const aviso = pgTable(
  "aviso",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    tipo: tipoAvisoEnum("tipo").notNull(),
    activo: boolean("activo").notNull(),
    hora: text("hora").notNull(), // "HH:MM", hora argentina
    ultimoEnvio: date("ultimo_envio"),
  },
  (t) => [primaryKey({ columns: [t.userId, t.tipo] })],
);

export const suscripcionPush = pgTable("suscripcion_push", {
  id: serial("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  endpoint: text("endpoint").notNull().unique(),
  p256dh: text("p256dh").notNull(),
  auth: text("auth").notNull(),
  creadoEn: timestamp("creado_en").defaultNow().notNull(),
});

/** Ejercicio extra (fuera de la rutina ya contada en el nivel de actividad). */
export const ejercicio = pgTable(
  "ejercicio",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    fecha: date("fecha").notNull(),
    nombre: text("nombre").notNull(),
    minutos: integer("minutos").notNull(),
    met: num("met"), // null = kcal cargadas a mano (reloj, Strava)
    kcal: integer("kcal").notNull(),
    creadoEn: timestamp("creado_en").defaultNow().notNull(),
  },
  (t) => [index("ejercicio_usuario_fecha").on(t.userId, t.fecha)],
);
