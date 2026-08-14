"use client";

import { useState, useTransition } from "react";
import { crearPedido } from "../actions";

type Producto = { id: number; nombre: string; unidad: string };
type Proveedor = { id: number; nombre: string; products: Producto[] };

type Item = { productId: number | null; cantidad: string };

function hoyISO() {
  return new Date().toISOString().slice(0, 10);
}

export function PedidoForm({ providers }: { providers: Proveedor[] }) {
  const [providerId, setProviderId] = useState<number | "">(providers[0]?.id ?? "");
  const [fecha, setFecha] = useState(hoyISO());
  const [notas, setNotas] = useState("");
  const [items, setItems] = useState<Item[]>([{ productId: null, cantidad: "1" }]);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const provider = providers.find((p) => p.id === providerId);

  function updateItem(idx: number, patch: Partial<Item>) {
    setItems((prev) => prev.map((it, i) => (i === idx ? { ...it, ...patch } : it)));
  }

  function addItem() {
    setItems((prev) => [...prev, { productId: null, cantidad: "1" }]);
  }

  function removeItem(idx: number) {
    setItems((prev) => prev.filter((_, i) => i !== idx));
  }

  function submit(confirmado: boolean) {
    setError(null);

    if (!providerId) {
      setError("Elegí un proveedor.");
      return;
    }
    const parsedItems = items
      .filter((it) => it.productId != null)
      .map((it) => ({ productId: it.productId, cantidad: parseFloat(it.cantidad) }));

    if (parsedItems.length === 0) {
      setError("Agregá al menos un producto.");
      return;
    }
    if (parsedItems.some((it) => isNaN(it.cantidad) || it.cantidad <= 0)) {
      setError("Revisá las cantidades.");
      return;
    }

    startTransition(async () => {
      const res = await crearPedido({
        providerId,
        fecha,
        notas: notas.trim() || undefined,
        confirmado,
        items: parsedItems,
      });
      if (res?.error) setError(res.error);
    });
  }

  return (
    <div className="space-y-5 rounded-2xl bg-white p-6 shadow-sm">
      <div>
        <label className="mb-1 block text-sm font-medium text-gray-700">Proveedor</label>
        <select
          value={providerId}
          onChange={(e) => {
            setProviderId(Number(e.target.value));
            setItems([{ productId: null, cantidad: "1" }]);
          }}
          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-[#7B241C] focus:outline-none"
        >
          {providers.map((p) => (
            <option key={p.id} value={p.id}>
              {p.nombre}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium text-gray-700">
          Fecha del pedido
        </label>
        <input
          type="date"
          value={fecha}
          onChange={(e) => setFecha(e.target.value)}
          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-[#7B241C] focus:outline-none"
        />
      </div>

      <div>
        <div className="mb-2 flex items-center justify-between">
          <label className="block text-sm font-medium text-gray-700">Productos</label>
          <button
            type="button"
            onClick={addItem}
            className="text-xs font-medium text-[#7B241C] underline"
          >
            + Agregar producto
          </button>
        </div>

        <div className="space-y-2">
          {items.map((item, idx) => (
            <div key={idx} className="flex items-center gap-2">
              <select
                value={item.productId ?? ""}
                onChange={(e) =>
                  updateItem(idx, { productId: e.target.value === "" ? null : Number(e.target.value) })
                }
                className="flex-1 rounded-lg border border-gray-300 px-2 py-1.5 text-sm focus:border-[#7B241C] focus:outline-none"
              >
                <option value="">Elegí un producto</option>
                {provider?.products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nombre} ({p.unidad})
                  </option>
                ))}
              </select>
              <input
                type="number"
                step="0.001"
                value={item.cantidad}
                onChange={(e) => updateItem(idx, { cantidad: e.target.value })}
                className="w-24 rounded-lg border border-gray-300 px-2 py-1.5 text-sm focus:border-[#7B241C] focus:outline-none"
              />
              {items.length > 1 && (
                <button type="button" onClick={() => removeItem(idx)} className="text-xs text-red-600">
                  Quitar
                </button>
              )}
            </div>
          ))}
          {provider?.products.length === 0 && (
            <p className="text-xs text-gray-400">
              Este proveedor todavía no tiene productos cargados en el catálogo.
            </p>
          )}
        </div>
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium text-gray-700">Notas (opcional)</label>
        <textarea
          value={notas}
          onChange={(e) => setNotas(e.target.value)}
          rows={2}
          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-[#7B241C] focus:outline-none"
        />
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => submit(false)}
          disabled={pending}
          className="flex-1 rounded-lg border border-[#7B241C] py-2 text-sm font-medium text-[#7B241C] transition hover:bg-[#FBF6EE] disabled:opacity-60"
        >
          Guardar borrador
        </button>
        <button
          type="button"
          onClick={() => submit(true)}
          disabled={pending}
          className="flex-1 rounded-lg bg-[#7B241C] py-2 text-sm font-medium text-white transition hover:opacity-90 disabled:opacity-60"
        >
          {pending ? "Guardando..." : "Confirmar pedido"}
        </button>
      </div>
    </div>
  );
}
