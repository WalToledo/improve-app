CREATE TYPE "public"."tipo_aviso" AS ENUM('desayuno', 'almuerzo', 'merienda', 'cena', 'peso', 'resumen');--> statement-breakpoint
CREATE TABLE "aviso" (
	"user_id" text NOT NULL,
	"tipo" "tipo_aviso" NOT NULL,
	"activo" boolean NOT NULL,
	"hora" text NOT NULL,
	"ultimo_envio" date,
	CONSTRAINT "aviso_user_id_tipo_pk" PRIMARY KEY("user_id","tipo")
);
--> statement-breakpoint
CREATE TABLE "suscripcion_push" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"endpoint" text NOT NULL,
	"p256dh" text NOT NULL,
	"auth" text NOT NULL,
	"creado_en" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "suscripcion_push_endpoint_unique" UNIQUE("endpoint")
);
--> statement-breakpoint
ALTER TABLE "aviso" ADD CONSTRAINT "aviso_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "suscripcion_push" ADD CONSTRAINT "suscripcion_push_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;