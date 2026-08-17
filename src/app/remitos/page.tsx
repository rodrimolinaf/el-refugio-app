import Link from "next/link";
import { db } from "@/db";
import { Header } from "@/components/header";
import { formatMoney } from "@/lib/saldo";

export const dynamic = "force-dynamic";

export default async function RemitosPage() {
  const allRemitos = await db.query.remitos.findMany({
    with: { provider: true },
    orderBy: (t, { desc }) => desc(t.createdAt),
    limit: 100,
  });

  const pendientes = allRemitos.filter((r) => r.estado === "PENDIENTE_REVISION");
  const resto = allRemitos.filter((r) => r.estado !== "PENDIENTE_REVISION");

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
          + Cargar remito
        </Link>
      </div>

      {allRemitos.length === 0 && (
        <p className="rounded-xl bg-white p-4 text-sm text-gray-500 shadow-sm">
          Todavía no cargaste ningún remito. Sacale una foto al primero y la IA se encarga de
          leerlo.
        </p>
      )}

      {pendientes.length > 0 && (
        <div className="mb-6">
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-amber-700">
            Esperando tu revisión ({pendientes.length})
          </h3>
          <ul className="space-y-2">
            {pendientes.map((r) => (
              <li key={r.id}>
                <Link
                  href={`/remitos/${r.id}/revisar`}
                  className="flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50 p-4 shadow-sm transition hover:bg-amber-100"
                >
                  <div>
                    <p className="font-medium text-gray-900">{r.provider.nombre}</p>
                    <p className="text-xs text-amber-700">
                      La IA lo leyó — falta que lo confirmes
                      {r.fecha ? ` · ${r.fecha}` : ""}
                    </p>
                  </div>
                  <span className="text-sm font-medium text-[#7B241C]">Revisar →</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      <ul className="space-y-3">
        {resto.map((r) => (
          <li key={r.id} className="rounded-xl bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="font-medium text-gray-900">{r.provider.nombre}</p>
              <p className="text-sm font-semibold text-gray-900">
                {r.montoTotal ? formatMoney(Number(r.montoTotal)) : "—"}
              </p>
            </div>
            <p className="mt-1 text-xs text-gray-500">
              {r.fecha ?? "Sin fecha"}
              {r.numeroRemito ? ` · Remito ${r.numeroRemito}` : ""}
              {r.estado === "DESCARTADO" ? " · Descartado" : ""}
            </p>
          </li>
        ))}
      </ul>
    </main>
  );
}
