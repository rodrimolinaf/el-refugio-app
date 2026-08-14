CREATE TYPE "public"."estado_registro" AS ENUM('PENDIENTE', 'ACREDITADO', 'EJEMPLO');--> statement-breakpoint
CREATE TYPE "public"."facturacion" AS ENUM('EN_NEGRO', 'FACTURADO');--> statement-breakpoint
CREATE TYPE "public"."forma_saldo" AS ENUM('ACUMULADA', 'POR_REMITO');--> statement-breakpoint
CREATE TYPE "public"."movimiento_tipo" AS ENUM('PEDIDO', 'PAGO', 'SALDO_INICIAL', 'AJUSTE');--> statement-breakpoint
CREATE TYPE "public"."regla_vencimiento" AS ENUM('SIN_VENCIMIENTO', 'DIAS_FIJOS', 'INFORMADO_POR_PROVEEDOR', 'PAGO_INMEDIATO', 'CONTRA_BOLETA');--> statement-breakpoint
CREATE TYPE "public"."remito_estado" AS ENUM('PENDIENTE_REVISION', 'CONFIRMADO', 'DESCARTADO');--> statement-breakpoint
CREATE TYPE "public"."role" AS ENUM('ADMIN', 'EMPLEADO');--> statement-breakpoint
CREATE TABLE "calendario_pedidos" (
	"id" serial PRIMARY KEY NOT NULL,
	"provider_id" integer NOT NULL,
	"dia_semana" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "devoluciones" (
	"id" serial PRIMARY KEY NOT NULL,
	"provider_id" integer NOT NULL,
	"product_id" integer,
	"fecha" date NOT NULL,
	"cantidad" numeric(12, 3) NOT NULL,
	"motivo" text,
	"precio_unitario" numeric(12, 2),
	"importe_a_favor" numeric(12, 2),
	"estado" "estado_registro" DEFAULT 'PENDIENTE' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "historial_precios" (
	"id" serial PRIMARY KEY NOT NULL,
	"product_id" integer NOT NULL,
	"fecha_carga" date NOT NULL,
	"precio_anterior" numeric(12, 2),
	"precio_nuevo" numeric(12, 2) NOT NULL,
	"variacion_pct" numeric(6, 4),
	"fuente" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "movimientos" (
	"id" serial PRIMARY KEY NOT NULL,
	"provider_id" integer NOT NULL,
	"remito_id" integer,
	"tipo" "movimiento_tipo" NOT NULL,
	"fecha" date NOT NULL,
	"product_id" integer,
	"cantidad" numeric(12, 3),
	"precio_unitario" numeric(12, 2),
	"importe_debe" numeric(12, 2),
	"importe_haber" numeric(12, 2),
	"saldo_informado_proveedor" numeric(12, 2),
	"detalle" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "pedido_items" (
	"id" serial PRIMARY KEY NOT NULL,
	"pedido_id" integer NOT NULL,
	"product_id" integer,
	"cantidad" numeric(12, 3) NOT NULL
);
--> statement-breakpoint
CREATE TABLE "pedidos" (
	"id" serial PRIMARY KEY NOT NULL,
	"provider_id" integer NOT NULL,
	"creado_por_user_id" integer,
	"fecha" date NOT NULL,
	"confirmado" boolean DEFAULT false NOT NULL,
	"notas" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "products" (
	"id" serial PRIMARY KEY NOT NULL,
	"provider_id" integer NOT NULL,
	"nombre" varchar(160) NOT NULL,
	"alias_remito" varchar(160),
	"codigo_catalogo" varchar(60),
	"precio_actual" numeric(12, 2),
	"unidad" varchar(20) DEFAULT 'unidad' NOT NULL,
	"vigente_desde" date,
	"notas" text,
	"activo" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "providers" (
	"id" serial PRIMARY KEY NOT NULL,
	"codigo" varchar(40) NOT NULL,
	"nombre" varchar(160) NOT NULL,
	"rubro" varchar(120),
	"facturacion" "facturacion" NOT NULL,
	"forma_saldo" "forma_saldo" NOT NULL,
	"regla_vencimiento" "regla_vencimiento" NOT NULL,
	"dias_vencimiento" integer,
	"umbral_alerta_precio" numeric(5, 4) DEFAULT '0.02' NOT NULL,
	"seguimiento_faltantes" boolean DEFAULT false NOT NULL,
	"activo" boolean DEFAULT true NOT NULL,
	"notas" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "providers_codigo_unique" UNIQUE("codigo")
);
--> statement-breakpoint
CREATE TABLE "remito_items" (
	"id" serial PRIMARY KEY NOT NULL,
	"remito_id" integer NOT NULL,
	"product_id" integer,
	"nombre_leido" varchar(160) NOT NULL,
	"cantidad" numeric(12, 3) NOT NULL,
	"precio_unitario" numeric(12, 2),
	"importe" numeric(12, 2)
);
--> statement-breakpoint
CREATE TABLE "remitos" (
	"id" serial PRIMARY KEY NOT NULL,
	"provider_id" integer NOT NULL,
	"subido_por_user_id" integer,
	"archivo_url" text,
	"numero_remito" varchar(60),
	"fecha" date,
	"fecha_cobro" date,
	"monto_total" numeric(12, 2),
	"saldo_informado_proveedor" numeric(12, 2),
	"datos_extraidos" text,
	"estado" "remito_estado" DEFAULT 'PENDIENTE_REVISION' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" serial PRIMARY KEY NOT NULL,
	"nombre" varchar(120) NOT NULL,
	"email" varchar(200) NOT NULL,
	"password_hash" text NOT NULL,
	"role" "role" DEFAULT 'EMPLEADO' NOT NULL,
	"activo" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "users_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "vencimientos" (
	"id" serial PRIMARY KEY NOT NULL,
	"provider_id" integer NOT NULL,
	"movimiento_id" integer,
	"numero_comprobante" varchar(60),
	"fecha_entrega" date,
	"monto" numeric(12, 2) NOT NULL,
	"fecha_vencimiento" date NOT NULL,
	"fuente" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "calendario_pedidos" ADD CONSTRAINT "calendario_pedidos_provider_id_providers_id_fk" FOREIGN KEY ("provider_id") REFERENCES "public"."providers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "devoluciones" ADD CONSTRAINT "devoluciones_provider_id_providers_id_fk" FOREIGN KEY ("provider_id") REFERENCES "public"."providers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "devoluciones" ADD CONSTRAINT "devoluciones_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "historial_precios" ADD CONSTRAINT "historial_precios_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "movimientos" ADD CONSTRAINT "movimientos_provider_id_providers_id_fk" FOREIGN KEY ("provider_id") REFERENCES "public"."providers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "movimientos" ADD CONSTRAINT "movimientos_remito_id_remitos_id_fk" FOREIGN KEY ("remito_id") REFERENCES "public"."remitos"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "movimientos" ADD CONSTRAINT "movimientos_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pedido_items" ADD CONSTRAINT "pedido_items_pedido_id_pedidos_id_fk" FOREIGN KEY ("pedido_id") REFERENCES "public"."pedidos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pedido_items" ADD CONSTRAINT "pedido_items_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pedidos" ADD CONSTRAINT "pedidos_provider_id_providers_id_fk" FOREIGN KEY ("provider_id") REFERENCES "public"."providers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pedidos" ADD CONSTRAINT "pedidos_creado_por_user_id_users_id_fk" FOREIGN KEY ("creado_por_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_provider_id_providers_id_fk" FOREIGN KEY ("provider_id") REFERENCES "public"."providers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "remito_items" ADD CONSTRAINT "remito_items_remito_id_remitos_id_fk" FOREIGN KEY ("remito_id") REFERENCES "public"."remitos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "remito_items" ADD CONSTRAINT "remito_items_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "remitos" ADD CONSTRAINT "remitos_provider_id_providers_id_fk" FOREIGN KEY ("provider_id") REFERENCES "public"."providers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "remitos" ADD CONSTRAINT "remitos_subido_por_user_id_users_id_fk" FOREIGN KEY ("subido_por_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vencimientos" ADD CONSTRAINT "vencimientos_provider_id_providers_id_fk" FOREIGN KEY ("provider_id") REFERENCES "public"."providers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vencimientos" ADD CONSTRAINT "vencimientos_movimiento_id_movimientos_id_fk" FOREIGN KEY ("movimiento_id") REFERENCES "public"."movimientos"("id") ON DELETE no action ON UPDATE no action;