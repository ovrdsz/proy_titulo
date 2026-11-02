"use client";

import { useEffect, useRef, useState } from "react";

import { ModalResultado } from "@/components/admin/modal-resultado";
import { Boton } from "@/components/ui/boton";
import { Dialogo } from "@/components/ui/dialogo";

type Vista = "confirmar" | "exito" | "error";

/* Confirmación de borrado de un registro de administración. Reemplaza al
 * `window.confirm` nativo y muestra el resultado con la misma insignia que
 * los modales de ticket. */
export function ConfirmarEliminacion({
  titulo,
  recurso,
  id,
  onCerrar,
  onEliminado,
}: {
  titulo: string;
  recurso: string;
  id: string | number;
  onCerrar: () => void;
  onEliminado: () => void;
}) {
  const [vista, setVista] = useState<Vista>("confirmar");
  const [motivo, setMotivo] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [saliendo, setSaliendo] = useState(false);
  const temporizador = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (temporizador.current !== null) {
        window.clearTimeout(temporizador.current);
      }
    },
    [],
  );

  function cerrar() {
    if (enviando || saliendo) return;
    setSaliendo(true);
    // Respaldo por si el evento de animación no llega.
    temporizador.current = window.setTimeout(onCerrar, 700);
  }

  function cerrarTrasAnimacion() {
    if (temporizador.current !== null) {
      window.clearTimeout(temporizador.current);
    }
    onCerrar();
  }

  async function eliminar() {
    if (enviando) return;
    setEnviando(true);
    try {
      const respuesta = await fetch(
        `${recurso}/${encodeURIComponent(String(id))}`,
        { method: "DELETE" },
      );
      if (respuesta.ok) {
        onEliminado();
        setVista("exito");
        return;
      }
      const cuerpo = (await respuesta.json().catch(() => null)) as {
        detail?: string;
      } | null;
      setMotivo(
        cuerpo?.detail ??
          "No se pudo eliminar el registro. Intenta nuevamente.",
      );
      setVista("error");
    } catch {
      setMotivo("No se pudo conectar con el servidor. Revisa tu conexión.");
      setVista("error");
    } finally {
      setEnviando(false);
    }
  }

  if (vista !== "confirmar") {
    const exito = vista === "exito";
    return (
      <ModalResultado
        variante={exito ? "exito" : "error"}
        titulo={exito ? "Registro eliminado" : "No se puede eliminar"}
        detalle={
          exito ? "El registro se eliminó correctamente." : motivo
        }
        autoCerrar={exito ? 2_200 : 0}
        onCerrar={onCerrar}
      />
    );
  }

  return (
    <Dialogo
      etiqueta={`Eliminar ${titulo.toLowerCase()}`}
      saliendo={saliendo}
      onCerrar={cerrar}
      onSalida={cerrarTrasAnimacion}
      className="items-center justify-center bg-black/40 p-4"
    >
      <div
        className={`${
          saliendo ? "modal-panel-salida" : "modal-panel"
        } w-full max-w-md rounded-xl border border-ink-200 bg-surface p-5 shadow-xl`}
      >
        <h3 className="text-sm font-semibold text-ink-900">
          Eliminar {titulo.toLowerCase()}
        </h3>
        <p className="mt-1 text-[12px] text-ink-500">
          Esta acción no se puede deshacer.
        </p>
        <div className="mt-4 flex justify-end gap-2">
          <Boton
            type="button"
            variant="ghost"
            size="sm"
            onClick={cerrar}
            disabled={enviando}
          >
            Cancelar
          </Boton>
          <Boton
            type="button"
            variant="danger"
            size="sm"
            onClick={eliminar}
            disabled={enviando}
          >
            {enviando ? "Eliminando…" : "Eliminar"}
          </Boton>
        </div>
      </div>
    </Dialogo>
  );
}
