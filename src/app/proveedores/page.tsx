import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/db";
import { Header } from "@/components/header";
import { getSaldosPorProveedor, formatMoney } from "@/lib/saldo";
import { InstruccionesIA } from "./instrucciones-ia";

export const dynamic = "force-dynamic";

export default async function ProveedoresPage() {
  const session = await getServerSession(authOptions);
  const isAdmin = session?.user?.role === "ADMIN";

  const [allProviders, saldos] = await Promise.all([
    db.query.providers.findMany({
      with: { products: true },
      orderBy: (t, { asc }) => asc(t.nombre),
    }),
    getSaldosPorProveedor(),
  ]);

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">
      <Header />
      <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-gray-500">
        Proveedores
      </h2>

      <ul className="space-y-4">
        {allProviders.map((p) => {
          const saldo = saldos[p.id] ?? 0;
          return (
            <li key={p.id} className="rounded-xl bg-white p-4 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="font-medium text-gray-900">{p.nombre}</p>
                <p className="text-sm font-semibold text-gray-900">{formatMoney(saldo)}</p>
              </div>
              <p className="mb-2 text-xs text-gray-500">{p.rubro}</p>
              {p.notas && <p className="mb-2 text-sm text-gray-600">{p.notas}</p>}
              {p.products.length > 0 && (
                <ul className="mt-2 space-y-1 text-sm text-gray-700">
                  {p.products.map((prod) => (
                    <li key={prod.id}>
                      · {prod.nombre}
                      {prod.aliasRemito && prod.aliasRemito !== prod.nombre
                        ? ` (alias: ${prod.aliasRemito})`
                        : ""}
                      {prod.precioActual ? ` — $${prod.precioActual}/${prod.unidad}` : ""}
                    </li>
                  ))}
                </ul>
              )}
              {isAdmin && (
                <InstruccionesIA providerId={p.id} valorInicial={p.instruccionesExtraccion} />
              )}
            </li>
          );
        })}
      </ul>
    </main>
  );
}
