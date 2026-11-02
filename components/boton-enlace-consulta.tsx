"use client";

import { useState } from "react";

import { IconoEnlace } from "@/components/iconos";
import { Boton } from "@/components/ui/boton";

interface RespuestaEnlace {
  token?: string;
}

async function copiarAlPortapapeles(texto: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(texto);
      return true;
    }
  } catch {
    return false;
  }
  return false;
}

export function BotonEnlaceConsulta({ codigo }: { codigo: string }) {
  const [copiado, setCopiado] = useState(false);
  const [enlace, setEnlace] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [generando, setGenerando] = useState(false);

  async function generar() {
    if (generando) return;
    setGenerando(true);
    setError(null);
    setCopiado(false);

    try {
      const respuesta = await fetch(
        `/api/tickets/${encodeURIComponent(codigo)}/enlace-consulta`,
        { method: "POST" },
      );

      if (respuesta.status === 401) {
        setError("Tu sesión expiró. Inicia sesión nuevamente.");
        return;
      }

      if (respuesta.status !== 200) {
        setError("No se pudo generar el enlace.");
        return;
      }

      const datos = (await respuesta.json().catch(() => null)) as
        | RespuestaEnlace
        | null;
      if (!datos?.token) {
        setError("No se pudo generar el enlace.");
        return;
      }

      const url = `${window.location.origin}/consulta/${datos.token}`;
      setEnlace(url);
      setCopiado(await copiarAlPortapapeles(url));
    } catch {
      setError("No se pudo conectar con el servidor. Revisa tu conexión.");
    } finally {
      setGenerando(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Boton
        type="button"
        variant="secondary"
        size="sm"
        icon={<IconoEnlace className="h-3.5 w-3.5" />}
        onClick={generar}
        disabled={generando}
      >
        {generando
          ? "Generando…"
          : copiado
            ? "Enlace copiado"
            : "Generar enlace de consulta"}
      </Boton>
      {error ? (
        <span role="alert" className="text-[11px] font-medium text-red-600">
          {error}
        </span>
      ) : null}
      {enlace && !copiado && !error ? (
        <span className="max-w-full truncate text-[11px] text-ink-500">
          {enlace}
        </span>
      ) : null}
    </div>
  );
}
