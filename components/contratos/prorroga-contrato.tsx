"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Boton } from "@/components/ui/boton";
import { Campo, CampoTexto } from "@/components/ui/campo";
import { mapearErroresBackend } from "@/lib/contratos";

export function ProrrogaContrato({ codigo, fechaActual }: { codigo: string; fechaActual: string }) {
  const router = useRouter();
  const [nuevaFecha, setNuevaFecha] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");
  const [exito, setExito] = useState(false);

  async function guardar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setError("");
    setExito(false);
    if (!nuevaFecha || nuevaFecha <= fechaActual) {
      setError("Selecciona una fecha posterior al término actual.");
      return;
    }
    setGuardando(true);
    try {
      const respuesta = await fetch(`/api/contratos/${encodeURIComponent(codigo)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fecha_termino: nuevaFecha }),
      });
      const cuerpo = await respuesta.json().catch(() => null);
      if (!respuesta.ok) {
        const errores = mapearErroresBackend(cuerpo, { fecha_termino: "fecha" });
        setError(errores.fecha ?? errores.general ?? "No se pudo guardar la prórroga. Revisa tus permisos e intenta nuevamente.");
        return;
      }
      setExito(true);
      setNuevaFecha("");
      router.refresh();
    } catch {
      setError("No se pudo conectar con el servidor.");
    } finally {
      setGuardando(false);
    }
  }

  return (
    <details className="mt-4 rounded-xl border border-ink-200 bg-surface p-4">
      <summary className="cursor-pointer text-sm font-semibold text-ink-800">Prorrogar contrato {codigo}</summary>
      <form onSubmit={guardar} className="mt-3 flex flex-wrap items-end gap-3">
        <Campo label="Nueva fecha de término" required error={error} hint={`Término actual: ${fechaActual}`}>
          <CampoTexto type="date" value={nuevaFecha} min={fechaActual} required disabled={guardando}
            onChange={(evento) => { setNuevaFecha(evento.target.value); setError(""); setExito(false); }} />
        </Campo>
        <Boton type="submit" disabled={guardando}>{guardando ? "Guardando…" : "Guardar prórroga"}</Boton>
        {exito ? <p role="status" className="text-sm text-verde-700">Fecha de término actualizada.</p> : null}
      </form>
    </details>
  );
}
