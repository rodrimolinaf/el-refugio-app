import { db } from "@/db";

export const dynamic = "force-dynamic";

export default async function ProveedoresPage() {
  const allProviders = await db.query.providers.findMany({
    with: { products: true },
    orderBy: (t, { asc }) => asc(t.nombre),
  });

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">
      <h1 className="mb-6 text-xl font-semibold text-[#7B241C]">Proveedores</h1>

      <ul className="space-y-4">
        {allProviders.map((p) => (
          <li key={p.id} className="rounded-xl bg-white p-4 shadow-sm">
            <p className="font-medium text-gray-900">{p.nombre}</p>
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
          </li>
        ))}
      </ul>
    </main>
  );
}
