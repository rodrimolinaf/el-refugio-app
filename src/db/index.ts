import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

// En build time (o en local sin Postgres conectado) puede no existir DATABASE_URL todavía.
// Usamos un placeholder sintácticamente válido para no romper la recolección de rutas de Next;
// cualquier intento real de consulta sin una URL válida va a fallar recién en runtime, con un
// mensaje claro. En Vercel, DATABASE_URL se completa sola al agregar el store de Postgres desde
// la pestaña Storage del proyecto.
if (!process.env.DATABASE_URL) {
  console.warn(
    "[db] Falta DATABASE_URL — usando placeholder. Las consultas van a fallar hasta que se configure la variable de entorno."
  );
}

const connectionString =
  process.env.DATABASE_URL ?? "postgres://placeholder:placeholder@localhost:5432/placeholder";

const sql = neon(connectionString);

export const db = drizzle(sql, { schema });
