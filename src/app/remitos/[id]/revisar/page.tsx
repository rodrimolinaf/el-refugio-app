import { notFound, redirect } from "next/navigation";
import { db } from "@/db";
import { Header } from "@/components/header";
import { RevisionForm } from "./revision-form";

export const dynamic = "force-dynamic";

export default async function RevisarRemitoPage({ params }: PageProps<"/remitos/[id]/revisar">) {
  const { id } = await params;
  const remitoId = Number(id);
  if (isNaN(remitoId)) notFound();

  const remito = await db.query.remitos.findFirst({
    where: (t, { eq }) => eq(t.id, remitoId),
    with: {
      provider: { with: { products: { where: (t, { eq }) => eq(t.activo, true) } } },
      items: true,
    },
  });

  if (!remito) notFound();
  if (remito.estado === "CONFIRMADO") redirect("/remitos");

  let notasIA: string | null = null;
  if (remito.datosExtraidos) {
    try {
      const crudo = JSON.parse(remito.datosExtraidos);
      const toolUse = (crudo.content ?? []).find((b: { type: string }) => b.type === "tool_use");
      notasIA = toolUse?.input?.notasInterpretacion ?? null;
    } catch {
      notasIA = null;
    }
  }

  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8">
      <Header />
      <h2 className="mb-1 text-sm font-semibold uppercase tracking-wide text-gray-500">
        Revisar remito leído por IA
      </h2>
      <p className="mb-4 text-sm text-gray-500">
        {remito.provider.nombre} · comparalo con la foto/PDF y corregí lo que haga falta antes de
        confirmar.
      </p>
      <RevisionForm remito={remito} provider={remito.provider} items={remito.items} notasIA={notasIA} />
    </main>
  );
}
