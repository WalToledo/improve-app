CREATE TABLE "ejercicio" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"fecha" date NOT NULL,
	"nombre" text NOT NULL,
	"minutos" integer NOT NULL,
	"met" numeric,
	"kcal" integer NOT NULL,
	"creado_en" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "ejercicio" ADD CONSTRAINT "ejercicio_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "ejercicio_usuario_fecha" ON "ejercicio" USING btree ("user_id","fecha");