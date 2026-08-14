import Link from "next/link";
import { db } from "@/db";
import { Header } from "@/components/header";
import { getSaldosPorProveedor, formatMoney } from "@/lib/saldo";

export const dynamic = "force-dynamic";

const REGLA_LABEL: Record<string, string> = {
  SIN_VENCIMIENTO: "Sin vencimiento fijo",
  DIAS_FIJOS: "A días fijos desde la entrega",
  INFORMADO_POR_PROVEEDOR: "Vencimiento informado por el proveedor",
  PAGO_INMEDIATO: "Pago inmediato al descargar",
  CONTRA_BOLETA: "Pago a contra-boleta",
};

export default async function DashboardPage() {
  const [allProviders, saldos] = await Promise.all([
    db.query.providers.findMany({
      orderBy: (t, { asc }) => asc(t.nombre),
    }),
    getSaldosPorProveedor(),
  ]);

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">
      <Header />

      <section className="mb-6 flex flex-wrap gap-2">
        <Link
          href="/remitos/nuevo"
          className="rounded-lg bg-[#7B241C] px-3 py-2 text-sm font-medium text-white hover:opacity-90"
        >
          + Cargar remito
        </Link>
        <Link
          href="/pedidos/nuevo"
          className="rounded-lg border border-[#7B241C] px-3 py-2 text-sm font-medium text-[#7B241C] hover:bg-white"
        >
          + Armar pedido
        </Link>
        <Link
          href="/devoluciones/nueva"
          className="rounded-lg border border-[#7B241C] px-3 py-2 text-sm font-medium text-[#7B241C] hover:bg-white"
        >
          + Registrar devolución
        </Link>
      </section>

      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-gray-500">
          Proveedores ({allProviders.length})
        </h2>

        {allProviders.length === 0 && (
          <p className="rounded-xl bg-white p-4 text-sm text-gray-500 shadow-sm">
            Todavía no hay proveedores cargados. Corré el seed inicial (ver README) para dar de
            alta los primeros 4.
          </p>
        )}

        <ul className="space-y-3">
          {allProviders.map((p) => {
            const saldo = saldos[p.id] ?? 0;
            return (
              <li key={p.id} className="rounded-xl bg-white p-4 shadow-sm">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-gray-900">{p.nombre}</p>
                    <p className="text-xs text-gray-500">{p.rubro}</p>
                  </div>
                  <span className="rounded-full bg-[#FBF6EE] px-2 py-1 text-xs font-medium text-[#7B241C]">
                    {p.facturacion === "EN_NEGRO" ? "En negro" : "Facturado"}
                  </span>
                </div>
                <p className="mt-2 text-xs text-gray-500">
                  {REGLA_LABEL[p.reglaVencimiento] ?? p.reglaVencimiento}
                  {p.reglaVencimiento === "DIAS_FIJOS" && p.diasVencimiento
                    ? ` (${p.diasVencimiento} días)`
                    : ""}
                  {" · "}
                  Saldo {p.formaSaldo === "ACUMULADA" ? "acumulado" : "por remito"}
                </p>
                <p className="mt-2 text-sm font-semibold text-gray-900">
                  Saldo actual: {formatMoney(saldo)}
                </p>
              </li>
            );
          })}
        </ul>
      </section>

      <p className="mt-8 text-xs text-gray-400">
        <Link href="/proveedores" className="underline">
          Ver detalle de proveedores
        </Link>
      </p>
    </main>
  );
}
