import Link from "next/link";
import { db } from "@/db";
import { Header } from "@/components/header";
import { SubirRemitoForm } from "./subir-form";

export const dynamic = "force-dynamic";

export default async function NuevoRemitoPage() {
  const providers = await db.query.providers.findMany({
    where: (t, { eq }) => eq(t.activo, true),
    orderBy: (t, { asc }) => asc(t.nombre),
  });

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">
      <Header />
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500">
          Cargar remito
        </h2>
        <Link href="/remitos/nuevo/manual" className="text-xs font-medium text-[#7B241C] underline">
          Prefiero cargarlo a mano
        </Link>
      </div>
      <SubirRemitoForm providers={providers} />
    </main>
  );
}
