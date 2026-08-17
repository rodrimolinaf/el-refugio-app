"use client";

import { useMemo, useState, useTransition } from "react";
import { crearRemito } from "../../actions";

type Producto = {
  id: number;
  nombre: string;
  aliasRemito: string | null;
  precioActual: string | null;
  unidad: string;
};

type Proveedor = {
  id: number;
  nombre: string;
  formaSaldo: string;
  reglaVencimiento: string;
  diasVencimiento: number | null;
  products: Producto[];
};

type Item = {
  productId: number | null;
  nombreLeido: string;
  cantidad: string;
  precioUnitario: string;
};

function hoyISO() {
  return new Date().toISOString().slice(0, 10);
}

export function RemitoForm({ providers }: { providers: Proveedor[] }) {
  const [providerId, setProviderId] = useState<number | "">(providers[0]?.id ?? "");
  const [fecha, setFecha] = useState(hoyISO());
  const [numeroRemito, setNumeroRemito] = useState("");
  const [fechaCobro, setFechaCobro] = useState("");
  const [saldoInformado, setSaldoInformado] = useState("");
  const [items, setItems] = useState<Item[]>([
    { productId: null, nombreLeido: "", cantidad: "1", precioUnitario: "" },
  ]);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const provider = providers.find((p) => p.id === providerId);

  const montoTotal = useMemo(() => {
    return items.reduce((acc, it) => {
      const cant = parseFloat(it.cantidad);
      const precio = parseFloat(it.precioUnitario);
      if (!isNaN(cant) && !isNaN(precio)) return acc + cant * precio;
      return acc;
    }, 0);
  }, [items]);

  function updateItem(idx: number, patch: Partial<Item>) {
    setItems((prev) => prev.map((it, i) => (i === idx ? { ...it, ...patch } : it)));
  }

  function addItem() {
    setItems((prev) => [...prev, { productId: null, nombreLeido: "", cantidad: "1", precioUnitario: "" }]);
  }

  function removeItem(idx: number) {
    setItems((prev) => prev.filter((_, i) => i !== idx));
  }

  function onProductSelect(idx: number, productId: number | null) {
    const prod = provider?.products.find((p) => p.id === productId);
    updateItem(idx, {
      productId,
      nombreLeido: prod ? prod.nombre : items[idx].nombreLeido,
      precioUnitario: prod?.precioActual ? prod.precioActual : items[idx].precioUnitario,
    });
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!providerId) {
      setError("Elegí un proveedor.");
      return;
    }

    const parsedItems = items.map((it) => ({
      productId: it.productId,
      nombreLeido: it.nombreLeido.trim(),
      cantidad: parseFloat(it.cantidad),
      precioUnitario: it.precioUnitario.trim() === "" ? null : parseFloat(it.precioUnitario),
    }));

    if (parsedItems.some((it) => !it.nombreLeido || isNaN(it.cantidad) || it.cantidad <= 0)) {
      setError("Revisá los productos: falta nombre o la cantidad no es válida.");
      return;
    }

    startTransition(async () => {
      const res = await crearRemito({
        providerId,
        fecha,
        numeroRemito: numeroRemito.trim() || undefined,
        fechaCobro: fechaCobro || undefined,
        saldoInformadoProveedor: saldoInformado.trim() === "" ? null : parseFloat(saldoInformado),
        montoTotal,
        items: parsedItems,
      });
      if (res?.error) {
        setError(res.error);
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5 rounded-2xl bg-white p-6 shadow-sm">
      <div>
        <label className="mb-1 block text-sm font-medium text-gray-700">Proveedor</label>
        <select
          value={providerId}
          onChange={(e) => setProviderId(Number(e.target.value))}
          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-[#7B241C] focus:outline-none"
        >
          {providers.map((p) => (
            <option key={p.id} value={p.id}>
              {p.nombre}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">Fecha</label>
          <input
            type="date"
            value={fecha}
            onChange={(e) => setFecha(e.target.value)}
            required
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-[#7B241C] focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">N° de remito</label>
          <input
            type="text"
            value={numeroRemito}
            onChange={(e) => setNumeroRemito(e.target.value)}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-[#7B241C] focus:outline-none"
          />
        </div>
      </div>

      {provider?.reglaVencimiento === "INFORMADO_POR_PROVEEDOR" && (
        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">
            Fecha de vencimiento informada por el proveedor
          </label>
          <input
            type="date"
            value={fechaCobro}
            onChange={(e) => setFechaCobro(e.target.value)}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-[#7B241C] focus:outline-none"
          />
        </div>
      )}

      {provider?.formaSaldo === "ACUMULADA" && (
        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">
            Saldo acumulado que informa el proveedor (opcional)
          </label>
          <input
            type="number"
            step="0.01"
            value={saldoInformado}
            onChange={(e) => setSaldoInformado(e.target.value)}
            placeholder="Solo si el remito trae ese dato"
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-[#7B241C] focus:outline-none"
          />
        </div>
      )}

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

        <div className="space-y-3">
          {items.map((item, idx) => (
            <div key={idx} className="rounded-lg border border-gray-200 p-3">
              <div className="mb-2 flex items-center gap-2">
                <select
                  value={item.productId ?? ""}
                  onChange={(e) =>
                    onProductSelect(idx, e.target.value === "" ? null : Number(e.target.value))
                  }
                  className="flex-1 rounded-lg border border-gray-300 px-2 py-1.5 text-sm focus:border-[#7B241C] focus:outline-none"
                >
                  <option value="">Producto libre (escribir abajo)</option>
                  {provider?.products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nombre}
                    </option>
                  ))}
                </select>
                {items.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeItem(idx)}
                    className="text-xs text-red-600"
                  >
                    Quitar
                  </button>
                )}
              </div>

              <input
                type="text"
                placeholder="Nombre tal como figura en el remito"
                value={item.nombreLeido}
                onChange={(e) => updateItem(idx, { nombreLeido: e.target.value })}
                className="mb-2 w-full rounded-lg border border-gray-300 px-2 py-1.5 text-sm focus:border-[#7B241C] focus:outline-none"
              />

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block text-xs text-gray-500">Cantidad</label>
                  <input
                    type="number"
                    step="0.001"
                    value={item.cantidad}
                    onChange={(e) => updateItem(idx, { cantidad: e.target.value })}
                    className="w-full rounded-lg border border-gray-300 px-2 py-1.5 text-sm focus:border-[#7B241C] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-gray-500">Precio unitario</label>
                  <input
                    type="number"
                    step="0.01"
                    value={item.precioUnitario}
                    onChange={(e) => updateItem(idx, { precioUnitario: e.target.value })}
                    className="w-full rounded-lg border border-gray-300 px-2 py-1.5 text-sm focus:border-[#7B241C] focus:outline-none"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-gray-200 pt-4">
        <span className="text-sm font-medium text-gray-700">Monto total</span>
        <span className="text-lg font-semibold text-gray-900">
          ${montoTotal.toLocaleString("es-AR", { maximumFractionDigits: 2 })}
        </span>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-lg bg-[#7B241C] py-2 text-sm font-medium text-white transition hover:opacity-90 disabled:opacity-60"
      >
        {pending ? "Guardando..." : "Guardar remito"}
      </button>
    </form>
  );
}
