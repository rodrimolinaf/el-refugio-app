/**
 * Datos de los proveedores conocidos, compartidos entre el script de seed local
 * (npm run db:seed) y la pantalla de configuración inicial (/setup).
 */
import type { db as DbClient } from "./index";
import { providers, products } from "./schema";

export const providerSeeds = [
  {
    codigo: "latuf",
    nombre: "El Refugio de Omar (LATUF)",
    rubro: "Carne",
    facturacion: "EN_NEGRO" as const,
    formaSaldo: "ACUMULADA" as const,
    reglaVencimiento: "DIAS_FIJOS" as const,
    diasVencimiento: 21,
    seguimientoFaltantes: true,
    notas:
      "Pago en negro con descuento, precios reales distintos de la factura. Todo lo entregado un día vence a los 21 días.",
    productos: [
      { nombre: "Bife ancho S/tapa", aliasRemito: "Bife ancho", unidad: "kg" },
      { nombre: "Bife angosto", aliasRemito: "Bife de chorizo", unidad: "kg" },
      { nombre: "Tapa de Cuadril", aliasRemito: "Colita de cuadril", unidad: "kg" },
    ],
  },
  {
    codigo: "ericks",
    nombre: "Ericks (pizzas Nickys / pan Eriks)",
    rubro: "Pizzas y pan",
    facturacion: "FACTURADO" as const,
    formaSaldo: "POR_REMITO" as const,
    reglaVencimiento: "INFORMADO_POR_PROVEEDOR" as const,
    diasVencimiento: null,
    seguimientoFaltantes: false,
    notas: "Cuenta corriente facturada normal, pagada en efectivo. El saldo es por remito individual.",
    productos: [
      { nombre: "Pizza (Nickys)", aliasRemito: "NIKYS", unidad: "unidad" },
      { nombre: "Pan Hamburguesa (Eriks)", aliasRemito: "ERIKS", unidad: "unidad" },
    ],
  },
  {
    codigo: "olliari",
    nombre: "Nova Olliari Distribuidora (descartables)",
    rubro: "Plásticos / descartables",
    facturacion: "FACTURADO" as const,
    formaSaldo: "ACUMULADA" as const,
    reglaVencimiento: "INFORMADO_POR_PROVEEDOR" as const,
    diasVencimiento: null,
    seguimientoFaltantes: false,
    notas: "Cuenta corriente facturada normal. El saldo oficial es el que declara el proveedor al pie de su ficha.",
    productos: [] as { nombre: string; aliasRemito?: string; unidad: string; precioActual?: string }[],
  },
  {
    codigo: "la-flor",
    nombre: "Panadería y Confitería La Flor",
    rubro: "Pan y panificados",
    facturacion: "EN_NEGRO" as const,
    formaSaldo: "ACUMULADA" as const,
    reglaVencimiento: "SIN_VENCIMIENTO" as const,
    diasVencimiento: null,
    seguimientoFaltantes: false,
    notas:
      "Pago en negro. El remito diario trae el saldo acumulado que declara el proveedor (dato 'Rt°'). Se paga cuando Rodrigo decide, sin vencimiento fijo.",
    productos: [
      { nombre: "Pan", aliasRemito: "Pan", unidad: "kg", precioActual: "3000.00" },
      { nombre: "Panificados", aliasRemito: "Panificados", unidad: "kg", precioActual: "2400.00" },
      { nombre: "Campo", aliasRemito: "Campo", unidad: "kg", precioActual: "5000.00" },
    ],
  },
];

/**
 * Da de alta los 4 proveedores conocidos (si no existen todavía, por código) junto con
 * sus productos iniciales. Idempotente: correrlo más de una vez no duplica proveedores.
 */
export async function seedProviders(db: typeof DbClient) {
  const resumen: string[] = [];

  for (const p of providerSeeds) {
    const { productos, ...providerData } = p;

    const inserted = await db
      .insert(providers)
      .values(providerData)
      .onConflictDoNothing({ target: providers.codigo })
      .returning({ id: providers.id });

    let providerId: number | undefined = inserted[0]?.id;
    if (!providerId) {
      const existing = await db.query.providers.findFirst({
        where: (t, { eq }) => eq(t.codigo, p.codigo),
      });
      providerId = existing?.id;
    }
    if (!providerId) continue;

    for (const prod of productos) {
      await db.insert(products).values({
        providerId,
        nombre: prod.nombre,
        aliasRemito: prod.aliasRemito,
        unidad: prod.unidad,
        precioActual: "precioActual" in prod ? prod.precioActual : undefined,
      });
    }

    resumen.push(`${p.nombre} (${productos.length} producto(s))`);
  }

  return resumen;
}
