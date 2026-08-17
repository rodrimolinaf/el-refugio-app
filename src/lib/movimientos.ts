import { db } from "@/db";
import { movimientos, vencimientos } from "@/db/schema";

type ProviderReglas = {
  id: number;
  reglaVencimiento: string;
  diasVencimiento: number | null;
};

/**
 * Crea el movimiento (DEBE) de cuenta corriente para un remito confirmado, y si corresponde
 * según la regla del proveedor, el vencimiento asociado. Se usa tanto desde la carga manual
 * como desde la confirmación de un remito leído por IA — es el único lugar donde se decide
 * cómo impacta un remito en la cuenta corriente.
 */
export async function registrarMovimientoDeRemito(opts: {
  provider: ProviderReglas;
  remitoId: number;
  fecha: string;
  montoTotal: number;
  numeroRemito: string | null;
  saldoInformadoProveedor: number | null;
  fechaCobro: string | null;
}) {
  const [mov] = await db
    .insert(movimientos)
    .values({
      providerId: opts.provider.id,
      remitoId: opts.remitoId,
      tipo: "PEDIDO",
      fecha: opts.fecha,
      importeDebe: opts.montoTotal.toFixed(2),
      saldoInformadoProveedor:
        opts.saldoInformadoProveedor != null ? opts.saldoInformadoProveedor.toFixed(2) : null,
      detalle: opts.numeroRemito ? `Remito ${opts.numeroRemito}` : "Remito",
    })
    .returning({ id: movimientos.id });

  if (opts.provider.reglaVencimiento === "DIAS_FIJOS" && opts.provider.diasVencimiento) {
    const fechaEntrega = new Date(`${opts.fecha}T00:00:00`);
    const fechaVenc = new Date(fechaEntrega);
    fechaVenc.setDate(fechaVenc.getDate() + opts.provider.diasVencimiento);
    await db.insert(vencimientos).values({
      providerId: opts.provider.id,
      movimientoId: mov.id,
      numeroComprobante: opts.numeroRemito || null,
      fechaEntrega: opts.fecha,
      monto: opts.montoTotal.toFixed(2),
      fechaVencimiento: fechaVenc.toISOString().slice(0, 10),
      fuente: `Calculado (${opts.provider.diasVencimiento} días)`,
    });
  } else if (opts.provider.reglaVencimiento === "INFORMADO_POR_PROVEEDOR" && opts.fechaCobro) {
    await db.insert(vencimientos).values({
      providerId: opts.provider.id,
      movimientoId: mov.id,
      numeroComprobante: opts.numeroRemito || null,
      fechaEntrega: opts.fecha,
      monto: opts.montoTotal.toFixed(2),
      fechaVencimiento: opts.fechaCobro,
      fuente: "Informado por proveedor",
    });
  }

  return mov;
}
