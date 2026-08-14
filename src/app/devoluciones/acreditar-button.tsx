"use client";

import { useState, useTransition } from "react";
import { acreditarDevolucion } from "./actions";

export function AcreditarButton({ devolucionId }: { devolucionId: number }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="text-right">
      <button
        onClick={() =>
          startTransition(async () => {
            const res = await acreditarDevolucion(devolucionId);
            if (res?.error) setError(res.error);
          })
        }
        disabled={pending}
        className="text-xs font-medium text-[#7B241C] underline disabled:opacity-60"
      >
        {pending ? "Acreditando..." : "Marcar como acreditada"}
      </button>
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}
