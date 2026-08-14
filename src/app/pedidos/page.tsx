import Link from "next/link";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/db";
import { Header } from "@/components/header";
import { CalendarioEditor } from "./calendario-editor";
import { ConfirmarButton } from "./confirmar-button";

export const dynamic = "force-dynamic";

export default async function PedidosPage() {
  const session = await getServerSession(authOptions);
  const isAdmin = session?.user?.role === "ADMIN";

  const [providers, calendario, allPedidos] = await Promise.all([
    db.query.providers.findMany({
      where: (t, { eq }) => eq(t.activo, true),
      orderBy: (t, { asc }) => asc(t.nombre),
    }),
    db.query.calendarioPedidos.findMany(),
    db.query.pedidos.findMany({
      with: { provider: true, items: { with: { product: true } } },
      orderBy: (t, { desc }) => desc(t.fecha),
      limit: 50,
    }),
  ]);

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">
      <Header />

      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500">
          Calendario de pedidos
        </h2>
      </div>
      <div className="mb-8">
        <CalendarioEditor providers={providers} calendario={calendario} isAdmin={isAdmin} />
      </div>

      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500">
          Pedidos ({allPedidos.length})
        </h2>
        <Link
          href="/pedidos/nuevo"
          className="rounded-lg bg-[#7B241C] px-3 py-1.5 text-sm font-medium text-white hover:opacity-90"
        >
          + Nuevo pedido
        </Link>
      </div>

      {allPedidos.length === 0 && (
        <p className="rounded-xl bg-white p-4 text-sm text-gray-500 shadow-sm">
          Todavía no armaste ningún pedido.
        </p>
      )}

      <ul className="space-y-3">
        {allPedidos.map((p) => (
          <li key={p.id} className="rounded-xl bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="font-medium text-gray-900">{p.provider.nombre}</p>
              <span
                className={
                  p.confirmado
                    ? "rounded-full bg-green-50 px-2 py-1 text-xs font-medium text-green-700"
                    : "rounded-full bg-[#FBF6EE] px-2 py-1 text-xs font-medium text-[#7B241C]"
                }
              >
                {p.confirmado ? "Confirmado" : "Borrador"}
              </span>
            </div>
            <p className="mt-1 text-xs text-gray-500">{p.fecha}</p>
            <ul className="mt-2 space-y-0.5 text-sm text-gray-700">
              {p.items.map((it) => (
                <li key={it.id}>
                  · {it.product?.nombre ?? "Producto"} — {it.cantidad}
                </li>
              ))}
            </ul>
            {p.notas && <p className="mt-2 text-sm text-gray-600">{p.notas}</p>}
            {!p.confirmado && (
              <div className="mt-2 text-right">
                <ConfirmarButton pedidoId={p.id} />
              </div>
            )}
          </li>
        ))}
      </ul>
    </main>
  );
}
