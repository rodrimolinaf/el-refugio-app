"use server";

import { z } from "zod";
import { eq } from "drizzle-orm";
import { getServerSession } from "next-auth";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { db } from "@/db";
import { remitos, remitoItems, movimientos, vencimientos, providers } from "@/db/schema";

const itemSchema = z.object({
  productId: z.number().nullable(),
  nombreLeido: z.string().min(1, "Falta el nombre del producto"),
  cantidad: z.number().positive("La cantidad tiene que ser mayor a 0"),
  precioUnitario: z.number().nonnegative().nullable(),
});

const remitoSchema = z.object({
  providerId: z.number(),
  fecha: z.string().min(1, "Falta la fecha"),
  numeroRemito: z.string().optional(),
  fechaCobro: z.string().optional(),
  saldoInformadoProveedor: z.number().nullable().optional(),
  montoTotal: z.number().nonnegative(),
  items: z.array(itemSchema).min(1, "Agregá al menos un producto"),
});

export async function crearRemito(payload: unknown) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return { error: "No autorizado." };
  }

  const parsed = remitoSchema.safeParse(payload);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Datos inválidos." };
  }
  const data = parsed.data;

  const provider = await db.query.providers.findFirst({
    where: eq(providers.id, data.providerId),
  });
  if (!provider) {
    return { error: "Proveedor no encontrado." };
  }

  const [remito] = await db
    .insert(remitos)
    .values({
      providerId: data.providerId,
      subidoPorUserId: Number(session.user.id),
      numeroRemito: data.numeroRemito || null,
      fecha: data.fecha,
      fechaCobro: data.fechaCobro || null,
      montoTotal: data.montoTotal.toFixed(2),
      saldoInformadoProveedor:
        data.saldoInformadoProveedor != null ? data.saldoInformadoProveedor.toFixed(2) : null,
      estado: "CONFIRMADO",
    })
    .returning({ id: remitos.id });

  for (const item of data.items) {
    const importe = item.precioUnitario != null ? item.cantidad * item.precioUnitario : null;
    await db.insert(remitoItems).values({
      remitoId: remito.id,
      productId: item.productId,
      nombreLeido: item.nombreLeido,
      cantidad: item.cantidad.toString(),
      precioUnitario: item.precioUnitario != null ? item.precioUnitario.toFixed(2) : null,
      importe: importe != null ? importe.toFixed(2) : null,
    });
  }

  const [mov] = await db
    .insert(movimientos)
    .values({
      providerId: data.providerId,
      remitoId: remito.id,
      tipo: "PEDIDO",
      fecha: data.fecha,
      importeDebe: data.montoTotal.toFixed(2),
      saldoInformadoProveedor:
        data.saldoInformadoProveedor != null ? data.saldoInformadoProveedor.toFixed(2) : null,
      detalle: data.numeroRemito ? `Remito ${data.numeroRemito}` : "Remito",
    })
    .returning({ id: movimientos.id });

  if (provider.reglaVencimiento === "DIAS_FIJOS" && provider.diasVencimiento) {
    const fechaEntrega = new Date(`${data.fecha}T00:00:00`);
    const fechaVenc = new Date(fechaEntrega);
    fechaVenc.setDate(fechaVenc.getDate() + provider.diasVencimiento);
    await db.insert(vencimientos).values({
      providerId: data.providerId,
      movimientoId: mov.id,
      numeroComprobante: data.numeroRemito || null,
      fechaEntrega: data.fecha,
      monto: data.montoTotal.toFixed(2),
      fechaVencimiento: fechaVenc.toISOString().slice(0, 10),
      fuente: `Calculado (${provider.diasVencimiento} días)`,
    });
  } else if (provider.reglaVencimiento === "INFORMADO_POR_PROVEEDOR" && data.fechaCobro) {
    await db.insert(vencimientos).values({
      providerId: data.providerId,
      movimientoId: mov.id,
      numeroComprobante: data.numeroRemito || null,
      fechaEntrega: data.fecha,
      monto: data.montoTotal.toFixed(2),
      fechaVencimiento: data.fechaCobro,
      fuente: "Informado por proveedor",
    });
  }

  revalidatePath("/remitos");
  revalidatePath("/dashboard");
  revalidatePath("/proveedores");
  redirect("/remitos");
}
