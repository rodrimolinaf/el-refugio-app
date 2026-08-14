import Link from "next/link";
import { db } from "@/db";
import { Header } from "@/components/header";
import { formatMoney } from "@/lib/saldo";
import { AcreditarButton } from "./acreditar-button";

export const dynamic = "force-dynamic";

export default async function DevolucionesPage() {
  const all = await db.query.devoluciones.findMany({
    with: { provider: true, product: true },
    orderBy: (t, { desc }) => desc(t.fecha),
    limit: 100,
  });

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">
      <Header />

      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500">
          Devoluciones ({all.length})
        </h2>
        <Link
          href="/devoluciones/nueva"
          className="rounded-lg bg-[#7B241C] px-3 py-1.5 text-sm font-medium text-white hover:opacity-90"
        >
          + Nueva devolución
        </Link>
      </div>

      {all.length === 0 && (
        <p className="rounded-xl bg-white p-4 text-sm text-gray-500 shadow-sm">
          Todavía no registraste ninguna devolución.
        </p>
      )}

      <ul className="space-y-3">
        {all.map((d) => (
          <li key={d.id} className="rounded-xl bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="font-medium text-gray-900">{d.provider.nombre}</p>
              <p className="text-sm font-semibold text-gray-900">
                {d.importeAFavor ? formatMoney(Number(d.importeAFavor)) : "—"}
              </p>
            </div>
            <p className="mt-1 text-xs text-gray-500">
              {d.fecha}
              {d.product ? ` · ${d.product.nombre}` : ""}
              {d.motivo ? ` · ${d.motivo}` : ""}
            </p>
            <div className="mt-2 flex items-center justify-between">
              <span
                className={
                  d.estado === "ACREDITADO"
                    ? "rounded-full bg-green-50 px-2 py-1 text-xs font-medium text-green-700"
                    : "rounded-full bg-[#FBF6EE] px-2 py-1 text-xs font-medium text-[#7B241C]"
                }
              >
                {d.estado === "ACREDITADO" ? "Acreditada" : "Pendiente"}
              </span>
              {d.estado === "PENDIENTE" && <AcreditarButton devolucionId={d.id} />}
            </div>
          </li>
        ))}
      </ul>
    </main>
  );
}
