"use server";

import { z } from "zod";
import { and, eq } from "drizzle-orm";
import { getServerSession } from "next-auth";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { db } from "@/db";
import { pedidos, pedidoItems, calendarioPedidos } from "@/db/schema";

const itemSchema = z.object({
  productId: z.number().nullable(),
  cantidad: z.number().positive("La cantidad tiene que ser mayor a 0"),
});

const pedidoSchema = z.object({
  providerId: z.number(),
  fecha: z.string().min(1, "Falta la fecha"),
  notas: z.string().optional(),
  confirmado: z.boolean().default(false),
  items: z.array(itemSchema).min(1, "Agregá al menos un producto"),
});

export async function crearPedido(payload: unknown) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return { error: "No autorizado." };
  }

  const parsed = pedidoSchema.safeParse(payload);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Datos inválidos." };
  }
  const data = parsed.data;

  const [pedido] = await db
    .insert(pedidos)
    .values({
      providerId: data.providerId,
      creadoPorUserId: Number(session.user.id),
      fecha: data.fecha,
      confirmado: data.confirmado,
      notas: data.notas || null,
    })
    .returning({ id: pedidos.id });

  for (const item of data.items) {
    await db.insert(pedidoItems).values({
      pedidoId: pedido.id,
      productId: item.productId,
      cantidad: item.cantidad.toString(),
    });
  }

  revalidatePath("/pedidos");
  redirect("/pedidos");
}

export async function confirmarPedido(pedidoId: number) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return { error: "No autorizado." };
  }

  await db.update(pedidos).set({ confirmado: true }).where(eq(pedidos.id, pedidoId));
  revalidatePath("/pedidos");
  return { ok: true };
}

export async function toggleCalendarioDia(providerId: number, diaSemana: number) {
  const session = await getServerSession(authOptions);
  if (session?.user?.role !== "ADMIN") {
    return { error: "Solo un admin puede editar el calendario." };
  }

  const existing = await db.query.calendarioPedidos.findFirst({
    where: and(eq(calendarioPedidos.providerId, providerId), eq(calendarioPedidos.diaSemana, diaSemana)),
  });

  if (existing) {
    await db.delete(calendarioPedidos).where(eq(calendarioPedidos.id, existing.id));
  } else {
    await db.insert(calendarioPedidos).values({ providerId, diaSemana });
  }

  revalidatePath("/pedidos");
  return { ok: true };
}
