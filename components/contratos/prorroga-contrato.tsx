"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ModalResultado } from "@/components/admin/modal-resultado";
import { IconoCerrar, IconoCalendarioReloj } from "@/components/iconos";
import { Boton } from "@/components/ui/boton";
import { Campo, CampoTexto } from "@/components/ui/campo";
import { Dialogo } from "@/components/ui/dialogo";
import { formatearFecha, mapearErroresBackend } from "@/lib/contratos";

export function ProrrogaContrato({ codigo, fechaActual }: { codigo: string; fechaActual: string }) {
  const router = useRouter();
  const [abierto, setAbierto] = useState(false);
  const [nuevaFecha, setNuevaFecha] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");
  const [exito, setExito] = useState(false);

  function abrir() {
    setNuevaFecha("");
    setError("");
    setExito(false);
    setAbierto(true);
  }

  function cerrar() {
    if (guardando) return;
    setAbierto(false);
  }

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
      setAbierto(false);
      router.refresh();
    } catch {
      setError("No se pudo conectar con el servidor.");
    } finally {
      setGuardando(false);
    }
  }

  return (
    <>
      <Boton
        variant="primary"
        size="sm"
        className="w-full sm:w-auto"
        icon={<IconoCalendarioReloj className="h-4 w-4" />}
        onClick={abrir}
      >
        Prorrogar contrato {codigo}
      </Boton>
      {abierto ? (
        <Dialogo
          etiqueta={`Prorrogar contrato ${codigo}`}
          onCerrar={cerrar}
          className="items-center justify-center bg-black/40 p-4"
        >
          <div className="modal-panel w-full max-w-lg rounded-xl border border-ink-200 bg-surface p-5 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-ink-900">
                  Prorrogar contrato {codigo}
                </h2>
                <p className="mt-1 text-[12px] text-ink-500">
                  Actualiza la fecha de término sin modificar los demás antecedentes.
                </p>
              </div>
              <Boton
                variant="ghost"
                size="sm"
                aria-label="Cerrar"
                disabled={guardando}
                icon={<IconoCerrar className="h-4 w-4" />}
                onClick={cerrar}
              />
            </div>
            <form onSubmit={guardar} className="mt-4">
              <Campo label="Nueva fecha de término" required error={error} hint={`Término actual: ${formatearFecha(fechaActual)}`}>
                <CampoTexto
                  type="date"
                  value={nuevaFecha}
                  min={fechaActual}
                  required
                  disabled={guardando}
                  onChange={(evento) => {
                    setNuevaFecha(evento.target.value);
                    setError("");
                    setExito(false);
                  }}
                />
              </Campo>
              <div className="mt-5 flex flex-wrap justify-end gap-2">
                <Boton type="button" variant="ghost" disabled={guardando} onClick={cerrar}>
                  Cancelar
                </Boton>
                <Boton type="submit" disabled={guardando}>
                  {guardando ? "Guardando…" : "Guardar prórroga"}
                </Boton>
              </div>
            </form>
          </div>
        </Dialogo>
      ) : null}
      {exito ? (
        <ModalResultado
          variante="exito"
          titulo="Fecha de término actualizada"
          detalle="La prórroga del contrato se guardó correctamente."
          autoCerrar={2_200}
          onCerrar={() => setExito(false)}
        />
      ) : null}
    </>
  );
}
