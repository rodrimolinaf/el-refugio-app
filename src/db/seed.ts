/**
 * Seed inicial para desarrollo local: usuario admin + los 4 proveedores conocidos.
 * Uso: npm run db:seed (requiere DATABASE_URL y SEED_ADMIN_PASSWORD en el entorno).
 *
 * En producción no hace falta correr esto a mano: la pantalla /setup de la app hace lo
 * mismo (crear el admin + sembrar los proveedores) desde el navegador, una sola vez.
 */
import "dotenv/config";
import bcrypt from "bcryptjs";
import { db } from "./index";
import { users } from "./schema";
import { seedProviders } from "./seed-data";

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
    .values({ nombre: "Rodrigo", email: adminEmail, passwordHash, role: "ADMIN" })
    .onConflictDoNothing({ target: users.email });

  console.log(`Usuario admin listo: ${adminEmail}`);

  const resumen = await seedProviders(db);
  resumen.forEach((r) => console.log(`Proveedor listo: ${r}`));

  console.log("Seed completo.");
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
