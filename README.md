# El Refugio — App de proveedores

Login con roles, motor de perfiles de proveedor, cuenta corriente por proveedor, y carga de
remitos por foto/PDF leídos con IA. Los 4 proveedores conocidos (LATUF, Ericks, Olliari, La Flor)
están cargados como primeros casos de prueba.

## Stack

Next.js 16 (App Router) · Drizzle ORM + Postgres (Neon, vía el store de Vercel) · Vercel Blob
(fotos/PDF de remitos) · Claude (Anthropic API) para leer remitos · NextAuth (credenciales + roles
ADMIN/EMPLEADO) · Tailwind CSS.

## Poner esto en producción (Vercel) — pasos para Rodrigo

1. **Importar el proyecto.** En vercel.com → "Add New" → "Project" → elegí el repo
   `el-refugio-app`. Framework se detecta solo (Next.js).
2. **Agregar la base de datos.** Dentro del proyecto ya creado, pestaña **Storage** → **Create
   Database** → **Postgres** (es Neon por debajo). Al conectarlo, Vercel agrega sola la variable
   `DATABASE_URL` — no hay que copiar ni pegar nada.
3. **Agregar el storage de archivos** (para las fotos/PDF de remitos): pestaña **Storage** →
   **Create Database** → **Blob**. También agrega sola su variable (`BLOB_READ_WRITE_TOKEN`).
4. **Variables de entorno.** Settings → Environment Variables, agregá:
   - `NEXTAUTH_SECRET`: cualquier string largo al azar (por ejemplo generado con
     `openssl rand -base64 32`).
   - `SEED_ADMIN_PASSWORD`: la contraseña que quieras para tu login (ver paso 6).
   - `ANTHROPIC_API_KEY`: la generás en console.anthropic.com (cuenta y facturación aparte de tu
     suscripción a Claude) y la cargás acá — nunca la compartas por chat. Sin esto, "Cargar
     remito" no puede leer fotos/PDF (pero la carga manual sigue funcionando igual).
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

## Cómo funciona la carga de remitos con IA

- En `/remitos/nuevo` se sube una foto (o se saca directo con la cámara del celular) o un PDF del
  remito. El archivo se guarda en Vercel Blob y Claude lo lee para extraer proveedor, fecha,
  productos, cantidades y monto total.
- El remito queda en estado "pendiente de revisión" — **no impacta en la cuenta corriente todavía**.
  En `/remitos/[id]/revisar` se ve la foto/PDF al lado de los datos leídos, para corregir lo que
  haga falta antes de confirmar. Recién al confirmar se genera el movimiento en la cuenta
  corriente del proveedor (y el vencimiento, si corresponde según su regla).
- Cada proveedor tiene un campo de "instrucciones para la IA" (editable por un admin desde
  `/proveedores`) para anotar reglas propias de su formato — por ejemplo, si declara cajones o
  bultos con una cantidad de unidades adentro. Esas instrucciones se usan en cada lectura de ese
  proveedor, así la lectura mejora con el uso.
- Si una foto sale borrosa o la IA no puede leerla, siempre se puede cargar el remito a mano desde
  `/remitos/nuevo/manual`.

## Notas

- El panel `/dashboard` y `/proveedores` muestran el saldo actual de cada proveedor, calculado
  desde el historial de movimientos (remitos, pagos, ajustes por devoluciones acreditadas).
- El ícono/manifest de PWA ya están (`public/manifest.json`, `public/icons/`), así que en el
  celular vas a poder "Agregar a la pantalla de inicio". El ícono es un placeholder simple —
  se puede reemplazar por un logo real cuando quieras.
- Permisos finos por empleado (más allá de admin/empleado) quedan para una fase posterior, como
  hablamos.
- Exportar a Excel con códigos PLU para importar al sistema de gestión: pendiente hasta tener el
  formato de planilla y el listado de productos con PLU.
