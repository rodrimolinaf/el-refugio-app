"use client";

import { useTransition } from "react";
import { confirmarPedido } from "./actions";

export function ConfirmarButton({ pedidoId }: { pedidoId: number }) {
  const [pending, startTransition] = useTransition();

  return (
    <button
      onClick={() =>
        startTransition(async () => {
          await confirmarPedido(pedidoId);
        })
      }
      disabled={pending}
      className="text-xs font-medium text-[#7B241C] underline disabled:opacity-60"
    >
      {pending ? "Confirmando..." : "Marcar como confirmado"}
    </button>
  );
}
