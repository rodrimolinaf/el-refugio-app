"use client";

import { useMemo, useState, useTransition } from "react";
import { confirmarRemitoRevisado, descartarRemito } from "../../actions";

type Producto = {
  id: number;
  nombre: string;
  aliasRemito: string | null;
  precioActual: string | null;
  unidad: string;
};

type Provider = {
  id: number;
  nombre: string;
  formaSaldo: string;
  reglaVencimiento: string;
  diasVencimiento: number | null;
  products: Producto[];
};

type RemitoItemDb = {
  id: number;
  productId: number | null;
  nombreLeido: string;
  cantidad: string;
  precioUnitario: string | null;
};

type RemitoDb = {
  id: number;
  archivoUrl: string | null;
  numeroRemito: string | null;
  fecha: string | null;
  fechaCobro: string | null;
  montoTotal: string | null;
  saldoInformadoProveedor: string | null;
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

export function RevisionForm({
  remito,
  provider,
  items: itemsIniciales,
  notasIA,
}: {
  remito: RemitoDb;
  provider: Provider;
  items: RemitoItemDb[];
  notasIA: string | null;
}) {
  const [fecha, setFecha] = useState(remito.fecha ?? hoyISO());
  const [numeroRemito, setNumeroRemito] = useState(remito.numeroRemito ?? "");
  const [fechaCobro, setFechaCobro] = useState(remito.fechaCobro ?? "");
  const [saldoInformado, setSaldoInformado] = useState(remito.saldoInformadoProveedor ?? "");
  const [items, setItems] = useState<Item[]>(
    itemsIniciales.length > 0
      ? itemsIniciales.map((it) => ({
          productId: it.productId,
          nombreLeido: it.nombreLeido,
          cantidad: it.cantidad,
          precioUnitario: it.precioUnitario ?? "",
        }))
      : [{ productId: null, nombreLeido: "", cantidad: "1", precioUnitario: "" }]
  );
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const montoTotal = useMemo(() => {
    return items.reduce((acc, it) => {
      const cant = parseFloat(it.cantidad);
      const precio = parseFloat(it.precioUnitario);
      if (!isNaN(cant) && !isNaN(precio)) return acc + cant * precio;
      return acc;
    }, 0);
  }, [items]);

  const [montoManual, setMontoManual] = useState(remito.montoTotal ?? "");
  const montoFinal = montoManual.trim() !== "" ? parseFloat(montoManual) : montoTotal;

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
    const prod = provider.products.find((p) => p.id === productId);
    updateItem(idx, {
      productId,
      nombreLeido: prod ? prod.nombre : items[idx].nombreLeido,
    });
  }

  function handleConfirmar(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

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
    if (!fecha) {
      setError("Falta la fecha del remito.");
      return;
    }

    startTransition(async () => {
      const res = await confirmarRemitoRevisado({
        remitoId: remito.id,
        providerId: provider.id,
        fecha,
        numeroRemito: numeroRemito.trim() || undefined,
        fechaCobro: fechaCobro || undefined,
        saldoInformadoProveedor: saldoInformado.toString().trim() === "" ? null : parseFloat(saldoInformado.toString()),
        montoTotal: montoFinal,
        items: parsedItems,
      });
      if (res?.error) setError(res.error);
    });
  }

  function handleDescartar() {
    startTransition(async () => {
      const res = await descartarRemito(remito.id);
      if (res?.error) setError(res.error);
    });
  }

  return (
    <div className="grid gap-6 md:grid-cols-2">
      {remito.archivoUrl && (
        <div className="rounded-2xl bg-white p-3 shadow-sm md:sticky md:top-4 md:h-fit">
          <p className="mb-2 px-1 text-xs font-medium uppercase tracking-wide text-gray-400">
            Comprobante original
          </p>
          {remito.archivoUrl.toLowerCase().includes(".pdf") ? (
            <iframe src={remito.archivoUrl} className="h-[70vh] w-full rounded-lg border border-gray-200" />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={remito.archivoUrl} alt="Remito original" className="w-full rounded-lg" />
          )}
        </div>
      )}

      <form onSubmit={handleConfirmar} className="space-y-5 rounded-2xl bg-white p-6 shadow-sm">
        {notasIA && (
          <div className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
            <p className="mb-0.5 font-medium">La IA marcó esto para que revises:</p>
            <p>{notasIA}</p>
          </div>
        )}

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

        {provider.reglaVencimiento === "INFORMADO_POR_PROVEEDOR" && (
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

        {provider.formaSaldo === "ACUMULADA" && (
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Saldo acumulado que informa el proveedor (opcional)
            </label>
            <input
              type="number"
              step="0.01"
              value={saldoInformado}
              onChange={(e) => setSaldoInformado(e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-[#7B241C] focus:outline-none"
            />
          </div>
        )}

        <div>
          <div className="mb-2 flex items-center justify-between">
            <label className="block text-sm font-medium text-gray-700">
              Productos leídos ({items.length})
            </label>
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
                    className={`flex-1 rounded-lg border px-2 py-1.5 text-sm focus:border-[#7B241C] focus:outline-none ${
                      item.productId ? "border-green-300 bg-green-50" : "border-amber-300 bg-amber-50"
                    }`}
                  >
                    <option value="">Sin relacionar con el catálogo</option>
                    {provider.products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.nombre}
                      </option>
                    ))}
                  </select>
                  <button type="button" onClick={() => removeItem(idx)} className="text-xs text-red-600">
                    Quitar
                  </button>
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

        <div>
          <div className="flex items-center justify-between border-t border-gray-200 pt-4">
            <span className="text-sm font-medium text-gray-700">Monto total</span>
            <span className="text-lg font-semibold text-gray-900">
              ${montoFinal.toLocaleString("es-AR", { maximumFractionDigits: 2 })}
            </span>
          </div>
          <input
            type="number"
            step="0.01"
            value={montoManual}
            onChange={(e) => setMontoManual(e.target.value)}
            placeholder="Si el total no coincide con la suma de arriba, corregilo acá"
            className="mt-2 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-[#7B241C] focus:outline-none"
          />
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <div className="flex gap-2">
          <button
            type="button"
            onClick={handleDescartar}
            disabled={pending}
            className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-50 disabled:opacity-60"
          >
            Descartar
          </button>
          <button
            type="submit"
            disabled={pending}
            className="flex-1 rounded-lg bg-[#7B241C] py-2 text-sm font-medium text-white transition hover:opacity-90 disabled:opacity-60"
          >
            {pending ? "Guardando..." : "Confirmar remito"}
          </button>
        </div>
      </form>
    </div>
  );
}
