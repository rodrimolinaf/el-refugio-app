# El Refugio — App de proveedores

Fase 1 (base): login con roles, motor de perfiles de proveedor, y los 4 proveedores conocidos
(LATUF, Ericks, Olliari, La Flor) cargados como primeros casos de prueba. Remitos, devoluciones y
pedidos llegan en las próximas fases.

## Stack

Next.js 16 (App Router) · Drizzle ORM + Postgres (Neon, vía el store de Vercel) · NextAuth
(credenciales + roles ADMIN/EMPLEADO) · Tailwind CSS.

## Poner esto en producción (Vercel) — pasos para Rodrigo

1. **Importar el proyecto.** En vercel.com → "Add New" → "Project" → elegí el repo
   `el-refugio-app`. Framework se detecta solo (Next.js).
2. **Agregar la base de datos.** Dentro del proyecto ya creado, pestaña **Storage** → **Create
   Database** → **Postgres** (es Neon por debajo). Al conectarlo, Vercel agrega sola la variable
   `DATABASE_URL` — no hay que copiar ni pegar nada.
3. **Agregar el storage de archivos** (para las fotos de remitos, se usa recién en Fase 3):
   pestaña **Storage** → **Create Database** → **Blob**.
4. **Variables de entorno.** Settings → Environment Variables, agregá:
   - `NEXTAUTH_SECRET`: cualquier string largo al azar (por ejemplo generado con
     `openssl rand -base64 32`).
   - `SEED_ADMIN_PASSWORD`: la contraseña que quieras para tu login (ver paso 6).
   - Más adelante, en Fase 3: `ANTHROPIC_API_KEY` (la generás vos en console.anthropic.com y la
     cargás acá — nunca la compartas por chat).
5. **Deploy.** Con eso ya alcanza para que el build funcione — el `vercel-build` script corre las
   migraciones de base de datos solo antes de compilar.
6. **Cargar el usuario admin y los 4 proveedores (seed).** Esto se corre una sola vez, desde tu
   compu, apuntando a la base de Vercel:
   ```bash
   # copiá el DATABASE_URL real desde Vercel (Settings → Environment Variables → DATABASE_URL)
   export DATABASE_URL="el valor que copiaste"
   export SEED_ADMIN_PASSWORD="la contraseña que quieras"
   npm install
   npm run db:seed
   ```
   Entrás a la app con tu email (`rodri.molinaf@gmail.com`) y esa contraseña.

## Desarrollo local

```bash
npm install
cp .env.example .env   # completá DATABASE_URL, NEXTAUTH_SECRET, etc.
npm run db:migrate     # aplica el esquema a la base
npm run db:seed        # carga el admin + los 4 proveedores
npm run dev
```

## Notas de la Fase 1

- El panel `/dashboard` y `/proveedores` son de **solo lectura** por ahora: muestran el perfil de
  cada proveedor (facturación, regla de vencimiento, forma de saldo) tal como quedó definido en el
  motor de perfiles. Dar de alta un proveedor nuevo desde la interfaz (sin tocar código) es parte
  de una fase posterior — hoy se hace editando `src/db/seed.ts`.
- El ícono/manifest de PWA ya están (`public/manifest.json`, `public/icons/`), así que en el
  celular vas a poder "Agregar a la pantalla de inicio". El ícono es un placeholder simple —
  se puede reemplazar por un logo real cuando quieras.
- Permisos finos por empleado (más allá de admin/empleado) quedan para una fase posterior, como
  hablamos.
