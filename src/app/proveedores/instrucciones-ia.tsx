"use client";

import { useState, useTransition } from "react";
import { actualizarInstruccionesIA } from "./actions";

export function InstruccionesIA({
  providerId,
  valorInicial,
}: {
  providerId: number;
  valorInicial: string | null;
}) {
  const [abierto, setAbierto] = useState(false);
  const [texto, setTexto] = useState(valorInicial ?? "");
  const [guardado, setGuardado] = useState(true);
  const [pending, startTransition] = useTransition();

  function guardar() {
    startTransition(async () => {
      await actualizarInstruccionesIA(providerId, texto);
      setGuardado(true);
    });
  }

  if (!abierto) {
    return (
      <button
        type="button"
        onClick={() => setAbierto(true)}
        className="mt-2 text-xs font-medium text-[#7B241C] underline"
      >
        {valorInicial ? "Editar instrucciones para la IA" : "+ Agregar instrucciones para la IA"}
      </button>
    );
  }

  return (
    <div className="mt-2 rounded-lg bg-[#FBF6EE] p-3">
      <label className="mb-1 block text-xs font-medium text-gray-600">
        Cómo tiene que leer los remitos de este proveedor la IA (ej: &quot;declara cajones de 12
        unidades, multiplicar cantidad x 12&quot;)
      </label>
      <textarea
        value={texto}
        onChange={(e) => {
          setTexto(e.target.value);
          setGuardado(false);
        }}
        rows={3}
        className="w-full rounded-lg border border-gray-300 px-2 py-1.5 text-sm focus:border-[#7B241C] focus:outline-none"
      />
      <div className="mt-2 flex items-center gap-2">
        <button
          type="button"
          onClick={guardar}
          disabled={pending || guardado}
          className="rounded-lg bg-[#7B241C] px-3 py-1 text-xs font-medium text-white disabled:opacity-50"
        >
          {pending ? "Guardando..." : "Guardar"}
        </button>
        <button
          type="button"
          onClick={() => setAbierto(false)}
          className="text-xs text-gray-500 underline"
        >
          Cerrar
        </button>
      </div>
    </div>
  );
}
