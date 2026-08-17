import {
  pgTable,
  serial,
  text,
  varchar,
  integer,
  numeric,
  timestamp,
  boolean,
  pgEnum,
  date,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

// ---------- Enums ----------

export const roleEnum = pgEnum("role", ["ADMIN", "EMPLEADO"]);

export const facturacionEnum = pgEnum("facturacion", ["EN_NEGRO", "FACTURADO"]);

export const formaSaldoEnum = pgEnum("forma_saldo", [
  "ACUMULADA", // cuenta corriente acumulada (LATUF, La Flor, Olliari)
  "POR_REMITO", // saldo individual por remito (Ericks)
]);

export const reglaVencimientoEnum = pgEnum("regla_vencimiento", [
  "SIN_VENCIMIENTO", // saldo corriente, se paga cuando el dueño decide (La Flor)
  "DIAS_FIJOS", // vence a N dias de la entrega, calculado solo (LATUF = 21)
  "INFORMADO_POR_PROVEEDOR", // el proveedor informa la fecha en el comprobante (Olliari, Ericks)
  "PAGO_INMEDIATO", // se paga en el momento de la entrega
  "CONTRA_BOLETA", // se paga la entrega anterior cuando llega la proxima
]);

export const movimientoTipoEnum = pgEnum("movimiento_tipo", [
  "PEDIDO", // entrega/remito que genera deuda (DEBE)
  "PAGO", // pago del dueño al proveedor (HABER)
  "SALDO_INICIAL", // carga inicial migrada desde Excel/cuaderno
  "AJUSTE", // correccion manual
]);

export const estadoRegistroEnum = pgEnum("estado_registro", [
  "PENDIENTE",
  "ACREDITADO",
  "EJEMPLO", // fila de muestra, no cuenta para los totales
]);

export const remitoEstadoEnum = pgEnum("remito_estado", [
  "PENDIENTE_REVISION", // recien extraido por IA, sin confirmar
  "CONFIRMADO", // Rodrigo/empleado confirmo los datos
  "DESCARTADO",
]);

// ---------- Usuarios ----------

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  nombre: varchar("nombre", { length: 120 }).notNull(),
  email: varchar("email", { length: 200 }).notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: roleEnum("role").notNull().default("EMPLEADO"),
  activo: boolean("activo").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// ---------- Proveedores (motor de perfiles) ----------

export const providers = pgTable("providers", {
  id: serial("id").primaryKey(),
  codigo: varchar("codigo", { length: 40 }).notNull().unique(), // ej "latuf", "ericks"
  nombre: varchar("nombre", { length: 160 }).notNull(),
  rubro: varchar("rubro", { length: 120 }), // ej "Carne", "Plasticos/descartables"

  facturacion: facturacionEnum("facturacion").notNull(),
  formaSaldo: formaSaldoEnum("forma_saldo").notNull(),
  reglaVencimiento: reglaVencimientoEnum("regla_vencimiento").notNull(),
  diasVencimiento: integer("dias_vencimiento"), // solo si reglaVencimiento = DIAS_FIJOS

  umbralAlertaPrecio: numeric("umbral_alerta_precio", { precision: 5, scale: 4 })
    .notNull()
    .default("0.02"), // 2% default
  seguimientoFaltantes: boolean("seguimiento_faltantes").notNull().default(false),

  activo: boolean("activo").notNull().default(true),
  notas: text("notas"),
  // Instrucciones para la IA que lee remitos de este proveedor: cómo interpretar su formato
  // particular (ej. "declara cajones de 12 unidades, multiplicar cantidad x 12"). Se edita a
  // mano desde /proveedores y se suma al prompt de extracción — así la lectura mejora con el uso.
  instruccionesExtraccion: text("instrucciones_extraccion"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// ---------- Productos por proveedor ----------

export const products = pgTable("products", {
  id: serial("id").primaryKey(),
  providerId: integer("provider_id")
    .notNull()
    .references(() => providers.id, { onDelete: "cascade" }),
  nombre: varchar("nombre", { length: 160 }).notNull(),
  aliasRemito: varchar("alias_remito", { length: 160 }), // nombre que usa el proveedor si difiere
  codigoCatalogo: varchar("codigo_catalogo", { length: 60 }), // codigo del sistema de gestion (stock)
  precioActual: numeric("precio_actual", { precision: 12, scale: 2 }),
  unidad: varchar("unidad", { length: 20 }).notNull().default("unidad"), // kg, unidad, bulto, etc.
  vigenteDesde: date("vigente_desde"),
  notas: text("notas"),
  activo: boolean("activo").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// ---------- Historial de precios ----------

export const historialPrecios = pgTable("historial_precios", {
  id: serial("id").primaryKey(),
  productId: integer("product_id")
    .notNull()
    .references(() => products.id, { onDelete: "cascade" }),
  fechaCarga: date("fecha_carga").notNull(),
  precioAnterior: numeric("precio_anterior", { precision: 12, scale: 2 }),
  precioNuevo: numeric("precio_nuevo", { precision: 12, scale: 2 }).notNull(),
  variacionPct: numeric("variacion_pct", { precision: 6, scale: 4 }),
  fuente: text("fuente"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// ---------- Remitos (carga por foto/PDF) ----------

export const remitos = pgTable("remitos", {
  id: serial("id").primaryKey(),
  providerId: integer("provider_id")
    .notNull()
    .references(() => providers.id),
  subidoPorUserId: integer("subido_por_user_id").references(() => users.id),
  archivoUrl: text("archivo_url"), // Vercel Blob
  numeroRemito: varchar("numero_remito", { length: 60 }),
  fecha: date("fecha"),
  fechaCobro: date("fecha_cobro"), // si el proveedor la informa
  montoTotal: numeric("monto_total", { precision: 12, scale: 2 }),
  saldoInformadoProveedor: numeric("saldo_informado_proveedor", {
    precision: 12,
    scale: 2,
  }), // saldo acumulado que declara el proveedor al pie (Olliari, La Flor)
  datosExtraidos: text("datos_extraidos"), // JSON crudo de la extraccion IA, para auditar
  estado: remitoEstadoEnum("estado").notNull().default("PENDIENTE_REVISION"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const remitoItems = pgTable("remito_items", {
  id: serial("id").primaryKey(),
  remitoId: integer("remito_id")
    .notNull()
    .references(() => remitos.id, { onDelete: "cascade" }),
  productId: integer("product_id").references(() => products.id),
  nombreLeido: varchar("nombre_leido", { length: 160 }).notNull(), // tal como vino del remito
  cantidad: numeric("cantidad", { precision: 12, scale: 3 }).notNull(),
  precioUnitario: numeric("precio_unitario", { precision: 12, scale: 2 }),
  importe: numeric("importe", { precision: 12, scale: 2 }),
});

// ---------- Movimientos (ledger de cuenta corriente) ----------

export const movimientos = pgTable("movimientos", {
  id: serial("id").primaryKey(),
  providerId: integer("provider_id")
    .notNull()
    .references(() => providers.id),
  remitoId: integer("remito_id").references(() => remitos.id),
  tipo: movimientoTipoEnum("tipo").notNull(),
  fecha: date("fecha").notNull(),
  productId: integer("product_id").references(() => products.id),
  cantidad: numeric("cantidad", { precision: 12, scale: 3 }),
  precioUnitario: numeric("precio_unitario", { precision: 12, scale: 2 }),
  importeDebe: numeric("importe_debe", { precision: 12, scale: 2 }),
  importeHaber: numeric("importe_haber", { precision: 12, scale: 2 }),
  saldoInformadoProveedor: numeric("saldo_informado_proveedor", {
    precision: 12,
    scale: 2,
  }),
  detalle: text("detalle"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// ---------- Devoluciones ----------

export const devoluciones = pgTable("devoluciones", {
  id: serial("id").primaryKey(),
  providerId: integer("provider_id")
    .notNull()
    .references(() => providers.id),
  productId: integer("product_id").references(() => products.id),
  fecha: date("fecha").notNull(),
  cantidad: numeric("cantidad", { precision: 12, scale: 3 }).notNull(),
  motivo: text("motivo"),
  precioUnitario: numeric("precio_unitario", { precision: 12, scale: 2 }),
  importeAFavor: numeric("importe_a_favor", { precision: 12, scale: 2 }),
  estado: estadoRegistroEnum("estado").notNull().default("PENDIENTE"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// ---------- Vencimientos ----------

export const vencimientos = pgTable("vencimientos", {
  id: serial("id").primaryKey(),
  providerId: integer("provider_id")
    .notNull()
    .references(() => providers.id),
  movimientoId: integer("movimiento_id").references(() => movimientos.id),
  numeroComprobante: varchar("numero_comprobante", { length: 60 }),
  fechaEntrega: date("fecha_entrega"),
  monto: numeric("monto", { precision: 12, scale: 2 }).notNull(),
  fechaVencimiento: date("fecha_vencimiento").notNull(),
  fuente: text("fuente"), // "Calculado (21 dias)" | "Informado por proveedor" | etc.
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// ---------- Pedidos (calendario + carrito) ----------

export const pedidos = pgTable("pedidos", {
  id: serial("id").primaryKey(),
  providerId: integer("provider_id")
    .notNull()
    .references(() => providers.id),
  creadoPorUserId: integer("creado_por_user_id").references(() => users.id),
  fecha: date("fecha").notNull(),
  confirmado: boolean("confirmado").notNull().default(false),
  notas: text("notas"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const pedidoItems = pgTable("pedido_items", {
  id: serial("id").primaryKey(),
  pedidoId: integer("pedido_id")
    .notNull()
    .references(() => pedidos.id, { onDelete: "cascade" }),
  productId: integer("product_id").references(() => products.id),
  cantidad: numeric("cantidad", { precision: 12, scale: 3 }).notNull(),
});

// ---------- Calendario de pedidos (que proveedor se pide que dia de la semana) ----------

export const calendarioPedidos = pgTable("calendario_pedidos", {
  id: serial("id").primaryKey(),
  providerId: integer("provider_id")
    .notNull()
    .references(() => providers.id),
  diaSemana: integer("dia_semana").notNull(), // 0=domingo ... 6=sabado
});

// ---------- Relaciones (habilitan db.query.*.findMany({ with: {...} })) ----------

export const providersRelations = relations(providers, ({ many }) => ({
  products: many(products),
  remitos: many(remitos),
  movimientos: many(movimientos),
  devoluciones: many(devoluciones),
  vencimientos: many(vencimientos),
  pedidos: many(pedidos),
  calendario: many(calendarioPedidos),
}));

export const productsRelations = relations(products, ({ one, many }) => ({
  provider: one(providers, { fields: [products.providerId], references: [providers.id] }),
  historialPrecios: many(historialPrecios),
}));

export const historialPreciosRelations = relations(historialPrecios, ({ one }) => ({
  product: one(products, { fields: [historialPrecios.productId], references: [products.id] }),
}));

export const remitosRelations = relations(remitos, ({ one, many }) => ({
  provider: one(providers, { fields: [remitos.providerId], references: [providers.id] }),
  subidoPor: one(users, { fields: [remitos.subidoPorUserId], references: [users.id] }),
  items: many(remitoItems),
  movimientos: many(movimientos),
}));

export const remitoItemsRelations = relations(remitoItems, ({ one }) => ({
  remito: one(remitos, { fields: [remitoItems.remitoId], references: [remitos.id] }),
  product: one(products, { fields: [remitoItems.productId], references: [products.id] }),
}));

export const movimientosRelations = relations(movimientos, ({ one }) => ({
  provider: one(providers, { fields: [movimientos.providerId], references: [providers.id] }),
  remito: one(remitos, { fields: [movimientos.remitoId], references: [remitos.id] }),
  product: one(products, { fields: [movimientos.productId], references: [products.id] }),
}));

export const devolucionesRelations = relations(devoluciones, ({ one }) => ({
  provider: one(providers, { fields: [devoluciones.providerId], references: [providers.id] }),
  product: one(products, { fields: [devoluciones.productId], references: [products.id] }),
}));

export const vencimientosRelations = relations(vencimientos, ({ one }) => ({
  provider: one(providers, { fields: [vencimientos.providerId], references: [providers.id] }),
  movimiento: one(movimientos, { fields: [vencimientos.movimientoId], references: [movimientos.id] }),
}));

export const pedidosRelations = relations(pedidos, ({ one, many }) => ({
  provider: one(providers, { fields: [pedidos.providerId], references: [providers.id] }),
  creadoPor: one(users, { fields: [pedidos.creadoPorUserId], references: [users.id] }),
  items: many(pedidoItems),
}));

export const pedidoItemsRelations = relations(pedidoItems, ({ one }) => ({
  pedido: one(pedidos, { fields: [pedidoItems.pedidoId], references: [pedidos.id] }),
  product: one(products, { fields: [pedidoItems.productId], references: [products.id] }),
}));

export const calendarioPedidosRelations = relations(calendarioPedidos, ({ one }) => ({
  provider: one(providers, { fields: [calendarioPedidos.providerId], references: [providers.id] }),
}));

export const usersRelations = relations(users, ({ many }) => ({
  remitosSubidos: many(remitos),
  pedidosCreados: many(pedidos),
}));
