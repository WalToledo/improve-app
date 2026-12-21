CREATE TYPE "public"."comida" AS ENUM('desayuno', 'almuerzo', 'merienda', 'cena', 'snack');--> statement-breakpoint
CREATE TYPE "public"."fuente" AS ENUM('foto', 'texto', 'off', 'mis_alimentos');--> statement-breakpoint
CREATE TABLE "alimento_propio" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"nombre" text NOT NULL,
	"kcal_100" numeric NOT NULL,
	"proteina_100" numeric NOT NULL,
	"carbos_100" numeric NOT NULL,
	"grasa_100" numeric NOT NULL,
	"gramos_habituales" numeric NOT NULL,
	"usos" integer DEFAULT 1 NOT NULL,
	"ultimo_uso" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "alimento_propio_usuario_nombre" UNIQUE("user_id","nombre")
);
--> statement-breakpoint
CREATE TABLE "registro" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"fecha" date NOT NULL,
	"comida" "comida" NOT NULL,
	"nombre" text NOT NULL,
	"gramos" numeric NOT NULL,
	"kcal_100" numeric NOT NULL,
	"proteina_100" numeric NOT NULL,
	"carbos_100" numeric NOT NULL,
	"grasa_100" numeric NOT NULL,
	"fuente" "fuente" NOT NULL,
	"creado_en" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "alimento_propio" ADD CONSTRAINT "alimento_propio_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "registro" ADD CONSTRAINT "registro_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "registro_usuario_fecha" ON "registro" USING btree ("user_id","fecha");