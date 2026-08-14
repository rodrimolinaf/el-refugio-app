"use client";

import { useState, useTransition } from "react";
import { toggleCalendarioDia } from "./actions";

const DIAS = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];

type Proveedor = { id: number; nombre: string };

export function CalendarioEditor({
  providers,
  calendario,
  isAdmin,
}: {
  providers: Proveedor[];
  calendario: { providerId: number; diaSemana: number }[];
  isAdmin: boolean;
}) {
  const [marcado, setMarcado] = useState(() => {
    const set = new Set<string>();
    calendario.forEach((c) => set.add(`${c.providerId}-${c.diaSemana}`));
    return set;
  });
  const [pending, startTransition] = useTransition();

  function toggle(providerId: number, dia: number) {
    if (!isAdmin) return;
    const key = `${providerId}-${dia}`;
    setMarcado((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
    startTransition(async () => {
      await toggleCalendarioDia(providerId, dia);
    });
  }

  return (
    <div className="overflow-x-auto rounded-xl bg-white p-4 shadow-sm">
      <table className="w-full text-sm">
        <thead>
          <tr>
            <th className="pb-2 text-left font-medium text-gray-500">Proveedor</th>
            {DIAS.map((d) => (
              <th key={d} className="pb-2 text-center font-medium text-gray-500">
                {d}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {providers.map((p) => (
            <tr key={p.id} className="border-t border-gray-100">
              <td className="py-2 pr-2 text-gray-900">{p.nombre}</td>
              {DIAS.map((_, dia) => {
                const activo = marcado.has(`${p.id}-${dia}`);
                return (
                  <td key={dia} className="py-2 text-center">
                    <button
                      type="button"
                      disabled={!isAdmin || pending}
                      onClick={() => toggle(p.id, dia)}
                      className={
                        activo
                          ? "h-5 w-5 rounded-full bg-[#7B241C]"
                          : "h-5 w-5 rounded-full border border-gray-300"
                      }
                      aria-label={`${p.nombre} - ${DIAS[dia]}`}
                    />
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      {!isAdmin && (
        <p className="mt-3 text-xs text-gray-400">Solo un admin puede editar el calendario.</p>
      )}
    </div>
  );
}
