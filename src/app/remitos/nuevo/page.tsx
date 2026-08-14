import { db } from "@/db";
import { Header } from "@/components/header";
import { RemitoForm } from "./remito-form";

export const dynamic = "force-dynamic";

export default async function NuevoRemitoPage() {
  const providers = await db.query.providers.findMany({
    with: { products: { where: (t, { eq }) => eq(t.activo, true) } },
    where: (t, { eq }) => eq(t.activo, true),
    orderBy: (t, { asc }) => asc(t.nombre),
  });

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">
      <Header />
      <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-gray-500">
        Nuevo remito
      </h2>
      <RemitoForm providers={providers} />
    </main>
  );
}
