import Link from "next/link";
import { db } from "@/db";
import { Header } from "@/components/header";
import { formatMoney } from "@/lib/saldo";

export const dynamic = "force-dynamic";

const ESTADO_LABEL: Record<string, string> = {
  PENDIENTE_REVISION: "Pendiente de revisión",
  CONFIRMADO: "Confirmado",
  DESCARTADO: "Descartado",
};

export default async function RemitosPage() {
  const allRemitos = await db.query.remitos.findMany({
    with: { provider: true },
    orderBy: (t, { desc }) => desc(t.fecha),
    limit: 100,
  });

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">
      <Header />

      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500">
          Remitos ({allRemitos.length})
        </h2>
        <Link
          href="/remitos/nuevo"
          className="rounded-lg bg-[#7B241C] px-3 py-1.5 text-sm font-medium text-white hover:opacity-90"
        >
          + Nuevo remito
        </Link>
      </div>

      {allRemitos.length === 0 && (
        <p className="rounded-xl bg-white p-4 text-sm text-gray-500 shadow-sm">
          Todavía no cargaste ningún remito.
        </p>
      )}

      <ul className="space-y-3">
        {allRemitos.map((r) => (
          <li key={r.id} className="rounded-xl bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="font-medium text-gray-900">{r.provider.nombre}</p>
              <p className="text-sm font-semibold text-gray-900">
                {r.montoTotal ? formatMoney(Number(r.montoTotal)) : "—"}
              </p>
            </div>
            <p className="mt-1 text-xs text-gray-500">
              {r.fecha}
              {r.numeroRemito ? ` · Remito ${r.numeroRemito}` : ""}
              {" · "}
              {ESTADO_LABEL[r.estado] ?? r.estado}
            </p>
          </li>
        ))}
      </ul>
    </main>
  );
}
