import { db } from "@/db";
import { movimientos } from "@/db/schema";
import { eq } from "drizzle-orm";

/**
 * Saldo actual de un proveedor = suma de importeDebe - suma de importeHaber
 * de todos sus movimientos (remitos generan DEBE, pagos y devoluciones acreditadas
 * generan HABER). Se calcula al vuelo desde el ledger, nunca se guarda un total aparte.
 */
export async function getSaldoProveedor(providerId: number): Promise<number> {
  const movs = await db.query.movimientos.findMany({
    where: eq(movimientos.providerId, providerId),
    columns: { importeDebe: true, importeHaber: true },
  });

  return movs.reduce((acc, m) => {
    const debe = m.importeDebe ? Number(m.importeDebe) : 0;
    const haber = m.importeHaber ? Number(m.importeHaber) : 0;
    return acc + debe - haber;
  }, 0);
}

/**
 * Saldos de todos los proveedores activos, en un solo mapa providerId -> saldo.
 * Evita N consultas cuando se necesita mostrar el saldo de varios proveedores juntos
 * (dashboard, listado de proveedores).
 */
export async function getSaldosPorProveedor(): Promise<Record<number, number>> {
  const movs = await db.query.movimientos.findMany({
    columns: { providerId: true, importeDebe: true, importeHaber: true },
  });

  const saldos: Record<number, number> = {};
  for (const m of movs) {
    const debe = m.importeDebe ? Number(m.importeDebe) : 0;
    const haber = m.importeHaber ? Number(m.importeHaber) : 0;
    saldos[m.providerId] = (saldos[m.providerId] ?? 0) + debe - haber;
  }
  return saldos;
}

export function formatMoney(n: number): string {
  return n.toLocaleString("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 });
}
