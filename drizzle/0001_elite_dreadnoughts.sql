CREATE TYPE "public"."actividad" AS ENUM('sedentario', 'ligero', 'moderado', 'activo', 'muy_activo');--> statement-breakpoint
CREATE TYPE "public"."sexo" AS ENUM('hombre', 'mujer');--> statement-breakpoint
CREATE TABLE "perfil" (
	"user_id" text PRIMARY KEY NOT NULL,
	"sexo" "sexo" NOT NULL,
	"fecha_nacimiento" date NOT NULL,
	"altura_cm" integer NOT NULL,
	"actividad" "actividad" NOT NULL,
	"ritmo_kg_semana" numeric NOT NULL,
	"override_kcal" numeric,
	"override_proteina" numeric,
	"override_carbos" numeric,
	"override_grasa" numeric
);
--> statement-breakpoint
CREATE TABLE "peso" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"fecha" date NOT NULL,
	"kg" numeric NOT NULL,
	CONSTRAINT "peso_usuario_fecha" UNIQUE("user_id","fecha")
);
--> statement-breakpoint
ALTER TABLE "perfil" ADD CONSTRAINT "perfil_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "peso" ADD CONSTRAINT "peso_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;