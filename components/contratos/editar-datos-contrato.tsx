"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ModalResultado } from "@/components/admin/modal-resultado";
import { IconoCerrar, IconoLapiz } from "@/components/iconos";
import { Boton } from "@/components/ui/boton";
import { Campo, CampoTexto } from "@/components/ui/campo";
import { Dialogo } from "@/components/ui/dialogo";
import { formatearMonto, mapearErroresBackend } from "@/lib/contratos";
import { MAX_ID_LICITACION } from "@/lib/limites";

export function EditarDatosContrato({
  codigo,
  idLicitacion,
  montoActual,
}: {
  codigo: string;
  idLicitacion: string;
  montoActual: number | null;
}) {
  const router = useRouter();
  const [abierto, setAbierto] = useState(false);
  const [licitacion, setLicitacion] = useState(idLicitacion);
  const [monto, setMonto] = useState(montoActual === null ? "" : String(montoActual));
  const [motivo, setMotivo] = useState("");
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [errorGeneral, setErrorGeneral] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [exito, setExito] = useState(false);

  function abrir() {
    setLicitacion(idLicitacion);
    setMonto(montoActual === null ? "" : String(montoActual));
    setMotivo("");
    setErrores({});
    setErrorGeneral("");
    setExito(false);
    setAbierto(true);
  }

  function cerrar() {
    if (guardando) return;
    setAbierto(false);
  }

  async function guardar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setErrores({});
    setErrorGeneral("");

    const montoNumero = monto.trim() === "" ? null : Number(monto);
    const cambiaMonto = montoNumero !== montoActual;
    const cambiaLicitacion = licitacion.trim() !== idLicitacion;

    if (!cambiaMonto && !cambiaLicitacion) {
      setErrorGeneral("No hay cambios para guardar.");
      return;
    }
    if (montoNumero !== null && (!Number.isFinite(montoNumero) || montoNumero < 0)) {
      setErrores({ monto: "Indica un monto válido en pesos." });
      return;
    }
    if (cambiaMonto && !motivo.trim()) {
      setErrores({ motivo: "Indica el motivo del cambio de monto." });
      return;
    }

    const cuerpo: Record<string, unknown> = {};
    if (cambiaLicitacion) cuerpo.id_licitacion = licitacion.trim();
    if (cambiaMonto) {
      cuerpo.monto_actual = montoNumero;
      cuerpo.motivo_monto = motivo.trim();
    }

    setGuardando(true);
    try {
      const respuesta = await fetch(`/api/contratos/${encodeURIComponent(codigo)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(cuerpo),
      });
      const respuestaCuerpo = await respuesta.json().catch(() => null);

      if (!respuesta.ok) {
        const mapeados = mapearErroresBackend(respuestaCuerpo, {
          id_licitacion: "licitacion",
          monto_actual: "monto",
          motivo_monto: "motivo",
        });
        setErrores(mapeados);
        if (!mapeados.general) {
          setErrorGeneral("No se pudieron guardar los datos. Revisa tus permisos.");
        }
        return;
      }

      setExito(true);
      setAbierto(false);
      router.refresh();
    } catch {
      setErrorGeneral("No se pudo conectar con el servidor.");
    } finally {
      setGuardando(false);
    }
  }

  return (
    <>
      <Boton
        variant="secondary"
        size="sm"
        className="w-full sm:w-auto"
        icon={<IconoLapiz className="h-4 w-4" />}
        onClick={abrir}
      >
        Editar datos del contrato {codigo}
      </Boton>
      {abierto ? (
        <Dialogo
          etiqueta={`Editar datos del contrato ${codigo}`}
          onCerrar={cerrar}
          className="items-center justify-center bg-black/40 p-4"
        >
          <div className="modal-panel w-full max-w-lg rounded-xl border border-ink-200 bg-surface p-5 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-ink-900">
                  Editar datos del contrato {codigo}
                </h2>
                <p className="mt-1 text-sm text-ink-500">
                  Actualiza el ID de licitación o el monto vigente del contrato.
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
              {errorGeneral ? (
                <p
                  role="alert"
                  className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-700"
                >
                  {errorGeneral}
                </p>
              ) : null}
              <div className="grid gap-3">
                <Campo label="ID de licitación" error={errores.licitacion}>
                  <CampoTexto
                    className="font-mono text-sm"
                    maxLength={MAX_ID_LICITACION}
                    value={licitacion}
                    disabled={guardando}
                    onChange={(evento) => setLicitacion(evento.target.value)}
                  />
                </Campo>
                <Campo
                  label="Monto actualizado"
                  error={errores.monto}
                  hint={
                    montoActual === null
                      ? "En pesos"
                      : `Monto actual: ${formatearMonto(montoActual)}`
                  }
                >
                  <CampoTexto
                    type="number"
                    min={0}
                    step={1}
                    className="tabular-nums"
                    value={monto}
                    disabled={guardando}
                    onChange={(evento) => setMonto(evento.target.value)}
                  />
                </Campo>
                <Campo
                  label="Motivo del cambio de monto"
                  error={errores.motivo}
                  hint="Obligatorio si modificas el monto."
                >
                  <CampoTexto
                    maxLength={300}
                    value={motivo}
                    disabled={guardando}
                    onChange={(evento) => setMotivo(evento.target.value)}
                  />
                </Campo>
              </div>
              <div className="mt-5 flex flex-wrap justify-end gap-2">
                <Boton type="button" variant="ghost" disabled={guardando} onClick={cerrar}>
                  Cancelar
                </Boton>
                <Boton type="submit" disabled={guardando}>
                  {guardando ? "Guardando…" : "Guardar cambios"}
                </Boton>
              </div>
            </form>
          </div>
        </Dialogo>
      ) : null}
      {exito ? (
        <ModalResultado
          variante="exito"
          titulo="Datos del contrato actualizados"
          detalle="Los cambios se guardaron correctamente."
          autoCerrar={2_200}
          onCerrar={() => setExito(false)}
        />
      ) : null}
    </>
  );
}
