"use server";

import { eq } from "drizzle-orm";
import { getServerSession } from "next-auth";
import { revalidatePath } from "next/cache";
import { authOptions } from "@/lib/auth";
import { db } from "@/db";
import { providers } from "@/db/schema";

export async function actualizarInstruccionesIA(providerId: number, texto: string) {
  const session = await getServerSession(authOptions);
  if (session?.user?.role !== "ADMIN") {
    return { error: "Solo un admin puede editar esto." };
  }

  await db
    .update(providers)
    .set({ instruccionesExtraccion: texto.trim() || null })
    .where(eq(providers.id, providerId));

  revalidatePath("/proveedores");
  return { ok: true };
}
