"use client";

import { useEffect } from "react";
import { Boton } from "@/components/ui/boton";
import { Tarjeta } from "@/components/ui/tarjeta";

export default function ErrorApp({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <Tarjeta className="max-w-xl p-6">
      <p className="text-[13px] font-semibold text-ink-900">
        No se pudo cargar esta página
      </p>
      <p className="mt-1 text-[12px] leading-relaxed text-ink-500">
        Ocurrió un problema al consultar los datos. Puedes intentar nuevamente;
        si el problema persiste, recarga la página.
      </p>
      <Boton className="mt-4" onClick={reset}>
        Reintentar
      </Boton>
    </Tarjeta>
  );
}
