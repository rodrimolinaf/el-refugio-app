"use server";

import { z } from "zod";
import { eq } from "drizzle-orm";
import { getServerSession } from "next-auth";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { db } from "@/db";
import { remitos, remitoItems, providers } from "@/db/schema";
import { registrarMovimientoDeRemito } from "@/lib/movimientos";
import { extraerRemitoConIA, matchearProducto } from "@/lib/extraccion-ia";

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

/** Alta manual (fallback cuando no hay foto/PDF, o la IA no pudo leer el remito). */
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

  await registrarMovimientoDeRemito({
    provider,
    remitoId: remito.id,
    fecha: data.fecha,
    montoTotal: data.montoTotal,
    numeroRemito: data.numeroRemito || null,
    saldoInformadoProveedor: data.saldoInformadoProveedor ?? null,
    fechaCobro: data.fechaCobro || null,
  });

  revalidatePath("/remitos");
  revalidatePath("/dashboard");
  revalidatePath("/proveedores");
  redirect("/remitos");
}

/**
 * Después de subir la foto/PDF a Blob, el cliente llama a esto con la URL. Baja el archivo,
 * se lo manda a la IA para extraer los datos, y guarda un remito en estado PENDIENTE_REVISION
 * (todavía no impacta en la cuenta corriente — eso pasa recién al confirmar la revisión).
 */
export async function procesarRemitoConIA(opts: { providerId: number; url: string; contentType: string }) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return { error: "No autorizado." };
  }

  const provider = await db.query.providers.findFirst({
    where: eq(providers.id, opts.providerId),
    with: { products: { where: (t, { eq }) => eq(t.activo, true) } },
  });
  if (!provider) {
    return { error: "Proveedor no encontrado." };
  }

  const archivoRes = await fetch(opts.url);
  if (!archivoRes.ok) {
    return { error: "No pude descargar el archivo que subiste. Probá de nuevo." };
  }
  const buffer = Buffer.from(await archivoRes.arrayBuffer());
  const archivoBase64 = buffer.toString("base64");

  const resultado = await extraerRemitoConIA({
    archivoBase64,
    contentType: opts.contentType,
    providerNombre: provider.nombre,
    productos: provider.products.map((p) => ({
      nombre: p.nombre,
      aliasRemito: p.aliasRemito,
      unidad: p.unidad,
    })),
    instruccionesExtraccion: provider.instruccionesExtraccion,
  });

  if ("error" in resultado) {
    return { error: resultado.error };
  }

  const { data, crudo } = resultado;

  const [remito] = await db
    .insert(remitos)
    .values({
      providerId: provider.id,
      subidoPorUserId: Number(session.user.id),
      archivoUrl: opts.url,
      numeroRemito: data.numeroRemito,
      fecha: data.fecha,
      fechaCobro: data.fechaCobro,
      montoTotal: data.montoTotal != null ? data.montoTotal.toFixed(2) : null,
      saldoInformadoProveedor:
        data.saldoInformadoProveedor != null ? data.saldoInformadoProveedor.toFixed(2) : null,
      datosExtraidos: crudo,
      estado: "PENDIENTE_REVISION",
    })
    .returning({ id: remitos.id });

  for (const item of data.items) {
    const match = matchearProducto(item.nombreLeido, provider.products);
    await db.insert(remitoItems).values({
      remitoId: remito.id,
      productId: match?.id ?? null,
      nombreLeido: item.nombreLeido,
      cantidad: item.cantidad.toString(),
      precioUnitario: item.precioUnitario != null ? item.precioUnitario.toFixed(2) : null,
      importe: item.importe != null ? item.importe.toFixed(2) : null,
    });
  }

  revalidatePath("/remitos");
  redirect(`/remitos/${remito.id}/revisar`);
}

const revisionSchema = remitoSchema.extend({
  remitoId: z.number(),
});

/** Confirma (con las correcciones que haya hecho el usuario) un remito leído por IA. */
export async function confirmarRemitoRevisado(payload: unknown) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return { error: "No autorizado." };
  }

  const parsed = revisionSchema.safeParse(payload);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Datos inválidos." };
  }
  const data = parsed.data;

  const remitoExistente = await db.query.remitos.findFirst({ where: eq(remitos.id, data.remitoId) });
  if (!remitoExistente) return { error: "Remito no encontrado." };
  if (remitoExistente.estado === "CONFIRMADO") return { error: "Este remito ya estaba confirmado." };

  const provider = await db.query.providers.findFirst({ where: eq(providers.id, data.providerId) });
  if (!provider) return { error: "Proveedor no encontrado." };

  await db
    .update(remitos)
    .set({
      providerId: data.providerId,
      numeroRemito: data.numeroRemito || null,
      fecha: data.fecha,
      fechaCobro: data.fechaCobro || null,
      montoTotal: data.montoTotal.toFixed(2),
      saldoInformadoProveedor:
        data.saldoInformadoProveedor != null ? data.saldoInformadoProveedor.toFixed(2) : null,
      estado: "CONFIRMADO",
    })
    .where(eq(remitos.id, data.remitoId));

  await db.delete(remitoItems).where(eq(remitoItems.remitoId, data.remitoId));
  for (const item of data.items) {
    const importe = item.precioUnitario != null ? item.cantidad * item.precioUnitario : null;
    await db.insert(remitoItems).values({
      remitoId: data.remitoId,
      productId: item.productId,
      nombreLeido: item.nombreLeido,
      cantidad: item.cantidad.toString(),
      precioUnitario: item.precioUnitario != null ? item.precioUnitario.toFixed(2) : null,
      importe: importe != null ? importe.toFixed(2) : null,
    });
  }

  await registrarMovimientoDeRemito({
    provider,
    remitoId: data.remitoId,
    fecha: data.fecha,
    montoTotal: data.montoTotal,
    numeroRemito: data.numeroRemito || null,
    saldoInformadoProveedor: data.saldoInformadoProveedor ?? null,
    fechaCobro: data.fechaCobro || null,
  });

  revalidatePath("/remitos");
  revalidatePath("/dashboard");
  revalidatePath("/proveedores");
  redirect("/remitos");
}

export async function descartarRemito(remitoId: number) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return { error: "No autorizado." };
  }
  await db.update(remitos).set({ estado: "DESCARTADO" }).where(eq(remitos.id, remitoId));
  revalidatePath("/remitos");
  redirect("/remitos");
}
