import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { db } from "@/db";
import { users } from "@/db/schema";
import { seedProviders } from "@/db/seed-data";

const setupSchema = z.object({
  nombre: z.string().min(1).max(120),
  email: z.string().email().max(200),
  password: z.string().min(8).max(200),
});

export async function POST(request: Request) {
  // Nadie puede usar este endpoint si ya existe al menos un usuario — evita que alguien
  // más reconfigure el admin después del primer uso.
  const existing = await db.query.users.findFirst();
  if (existing) {
    return NextResponse.json(
      { error: "La app ya está configurada. Andá a /login." },
      { status: 403 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = setupSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Datos inválidos. La contraseña debe tener al menos 8 caracteres." },
      { status: 400 }
    );
  }

  const { nombre, email, password } = parsed.data;
  const passwordHash = await bcrypt.hash(password, 12);

  await db.insert(users).values({
    nombre,
    email: email.toLowerCase(),
    passwordHash,
    role: "ADMIN",
  });

  const resumenProveedores = await seedProviders(db);

  return NextResponse.json({ ok: true, proveedores: resumenProveedores });
}
