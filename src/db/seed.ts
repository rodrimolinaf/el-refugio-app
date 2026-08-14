/**
 * Seed inicial: usuario admin (Rodrigo) + los 4 proveedores conocidos con su perfil,
 * como primeros casos de prueba del motor de perfiles de proveedor.
 *
 * Uso: npm run db:seed
 * Requiere DATABASE_URL configurada (Vercel la setea sola al conectar el store de Postgres).
 */
import "dotenv/config";
import bcrypt from "bcryptjs";
import { db } from "./index";
import { users, providers, products } from "./schema";

async function main() {
  const adminEmail = (process.env.SEED_ADMIN_EMAIL ?? "rodri.molinaf@gmail.com").toLowerCase();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;

  if (!adminPassword) {
    throw new Error(
      "Definí SEED_ADMIN_PASSWORD como variable de entorno antes de correr el seed (es la contraseña inicial de tu usuario admin)."
    );
  }

  const passwordHash = await bcrypt.hash(adminPassword, 12);

  await db
    .insert(users)
    .values({
      nombre: "Rodrigo",
      email: adminEmail,
      passwordHash,
      role: "ADMIN",
    })
    .onConflictDoNothing({ target: users.email });

  console.log(`Usuario admin listo: ${adminEmail}`);

  const providerSeeds = [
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
      notas:
        "Cuenta corriente facturada normal. El saldo oficial es el que declara el proveedor al pie de su ficha.",
      productos: [],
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

    console.log(`Proveedor listo: ${p.nombre} (${p.codigo}) — ${productos.length} producto(s)`);
  }

  console.log("Seed completo.");
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
