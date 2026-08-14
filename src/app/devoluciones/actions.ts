"use server";

import { z } from "zod";
import { eq } from "drizzle-orm";
import { getServerSession } from "next-auth";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { db } from "@/db";
import { devoluciones, movimientos } from "@/db/schema";

const devolucionSchema = z.object({
  providerId: z.number(),
  productId: z.number().nullable().optional(),
  fecha: z.string().min(1, "Falta la fecha"),
  cantidad: z.number().positive("La cantidad tiene que ser mayor a 0"),
  motivo: z.string().optional(),
  precioUnitario: z.number().nonnegative().nullable().optional(),
  importeAFavor: z.number().nonnegative().nullable().optional(),
});

export async function crearDevolucion(payload: unknown) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return { error: "No autorizado." };
  }

  const parsed = devolucionSchema.safeParse(payload);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Datos inválidos." };
  }
  const data = parsed.data;

  const importe =
    data.importeAFavor ??
    (data.precioUnitario != null ? data.cantidad * data.precioUnitario : null);

  await db.insert(devoluciones).values({
    providerId: data.providerId,
    productId: data.productId ?? null,
    fecha: data.fecha,
    cantidad: data.cantidad.toString(),
    motivo: data.motivo || null,
    precioUnitario: data.precioUnitario != null ? data.precioUnitario.toFixed(2) : null,
    importeAFavor: importe != null ? importe.toFixed(2) : null,
    estado: "PENDIENTE",
  });

  revalidatePath("/devoluciones");
  redirect("/devoluciones");
}

export async function acreditarDevolucion(devolucionId: number) {
  const session = await getServerSession(authOptions);
  if (session?.user?.role !== "ADMIN") {
    return { error: "Solo un admin puede acreditar una devolución." };
  }

  const dev = await db.query.devoluciones.findFirst({
    where: eq(devoluciones.id, devolucionId),
  });
  if (!dev) return { error: "Devolución no encontrada." };
  if (dev.estado === "ACREDITADO") return { error: "Ya estaba acreditada." };

  await db
    .update(devoluciones)
    .set({ estado: "ACREDITADO" })
    .where(eq(devoluciones.id, devolucionId));

  await db.insert(movimientos).values({
    providerId: dev.providerId,
    tipo: "AJUSTE",
    fecha: dev.fecha,
    productId: dev.productId,
    cantidad: dev.cantidad,
    precioUnitario: dev.precioUnitario,
    importeHaber: dev.importeAFavor ?? "0",
    detalle: `Devolución acreditada${dev.motivo ? `: ${dev.motivo}` : ""}`,
  });

  revalidatePath("/devoluciones");
  revalidatePath("/dashboard");
  revalidatePath("/proveedores");
  return { ok: true };
}
