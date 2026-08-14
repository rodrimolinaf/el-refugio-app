"use client";

import { useMemo, useState, useTransition } from "react";
import { crearDevolucion } from "../actions";

type Producto = { id: number; nombre: string };
type Proveedor = { id: number; nombre: string; products: Producto[] };

function hoyISO() {
  return new Date().toISOString().slice(0, 10);
}

export function DevolucionForm({ providers }: { providers: Proveedor[] }) {
  const [providerId, setProviderId] = useState<number | "">(providers[0]?.id ?? "");
  const [productId, setProductId] = useState<number | "">("");
  const [fecha, setFecha] = useState(hoyISO());
  const [cantidad, setCantidad] = useState("1");
  const [motivo, setMotivo] = useState("");
  const [precioUnitario, setPrecioUnitario] = useState("");
  const [importeAFavor, setImporteAFavor] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const provider = providers.find((p) => p.id === providerId);

  const importeCalculado = useMemo(() => {
    if (importeAFavor.trim() !== "") return parseFloat(importeAFavor);
    const cant = parseFloat(cantidad);
    const precio = parseFloat(precioUnitario);
    if (!isNaN(cant) && !isNaN(precio)) return cant * precio;
    return null;
  }, [cantidad, precioUnitario, importeAFavor]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!providerId) {
      setError("Elegí un proveedor.");
      return;
    }
    const cant = parseFloat(cantidad);
    if (isNaN(cant) || cant <= 0) {
      setError("La cantidad no es válida.");
      return;
    }

    startTransition(async () => {
      const res = await crearDevolucion({
        providerId,
        productId: productId === "" ? null : productId,
        fecha,
        cantidad: cant,
        motivo: motivo.trim() || undefined,
        precioUnitario: precioUnitario.trim() === "" ? null : parseFloat(precioUnitario),
        importeAFavor: importeAFavor.trim() === "" ? null : parseFloat(importeAFavor),
      });
      if (res?.error) setError(res.error);
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5 rounded-2xl bg-white p-6 shadow-sm">
      <div>
        <label className="mb-1 block text-sm font-medium text-gray-700">Proveedor</label>
        <select
          value={providerId}
          onChange={(e) => {
            setProviderId(Number(e.target.value));
            setProductId("");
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
          Producto (opcional)
        </label>
        <select
          value={productId}
          onChange={(e) => setProductId(e.target.value === "" ? "" : Number(e.target.value))}
          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-[#7B241C] focus:outline-none"
        >
          <option value="">Sin especificar</option>
          {provider?.products.map((p) => (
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
          <label className="mb-1 block text-sm font-medium text-gray-700">Cantidad</label>
          <input
            type="number"
            step="0.001"
            value={cantidad}
            onChange={(e) => setCantidad(e.target.value)}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-[#7B241C] focus:outline-none"
          />
        </div>
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium text-gray-700">Motivo</label>
        <input
          type="text"
          value={motivo}
          onChange={(e) => setMotivo(e.target.value)}
          placeholder="Ej: producto en mal estado, faltante, etc."
          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-[#7B241C] focus:outline-none"
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">Precio unitario</label>
          <input
            type="number"
            step="0.01"
            value={precioUnitario}
            onChange={(e) => setPrecioUnitario(e.target.value)}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-[#7B241C] focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">
            Importe a favor (opcional)
          </label>
          <input
            type="number"
            step="0.01"
            value={importeAFavor}
            onChange={(e) => setImporteAFavor(e.target.value)}
            placeholder="Se calcula solo si lo dejás vacío"
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-[#7B241C] focus:outline-none"
          />
        </div>
      </div>

      {importeCalculado != null && (
        <p className="text-sm text-gray-600">
          Importe a favor:{" "}
          <span className="font-semibold text-gray-900">
            ${importeCalculado.toLocaleString("es-AR", { maximumFractionDigits: 2 })}
          </span>
        </p>
      )}

      {error && <p className="text-sm text-red-600">{error}</p>}

      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-lg bg-[#7B241C] py-2 text-sm font-medium text-white transition hover:opacity-90 disabled:opacity-60"
      >
        {pending ? "Guardando..." : "Guardar devolución"}
      </button>
    </form>
  );
}
