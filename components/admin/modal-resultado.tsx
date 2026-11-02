"use client";

import { useEffect, useRef, useState } from "react";

import { Boton } from "@/components/ui/boton";
import { Dialogo } from "@/components/ui/dialogo";
import { InsigniaExito } from "@/components/ui/insignia-exito";

/* Cartel de resultado de una acción de administración: check verde o cruz
 * roja. Con `autoCerrar` se cierra solo; sin él queda abierto con un botón
 * Cerrar. Reutiliza las animaciones de los modales de ticket. */
export function ModalResultado({
  variante,
  titulo,
  detalle,
  autoCerrar = 0,
  onCerrar,
}: {
  variante: "exito" | "error";
  titulo: string;
  detalle: string;
  autoCerrar?: number;
  onCerrar: () => void;
}) {
  const [saliendo, setSaliendo] = useState(false);
  const respaldo = useRef<number | null>(null);
  const cerrarRef = useRef(onCerrar);

  useEffect(() => {
    cerrarRef.current = onCerrar;
  }, [onCerrar]);

  useEffect(
    () => () => {
      if (respaldo.current !== null) window.clearTimeout(respaldo.current);
    },
    [],
  );

  useEffect(() => {
    if (!autoCerrar) return;
    const id = window.setTimeout(() => {
      setSaliendo(true);
      // Respaldo por si el evento de animación no llega.
      respaldo.current = window.setTimeout(() => cerrarRef.current(), 700);
    }, autoCerrar);
    return () => window.clearTimeout(id);
  }, [autoCerrar]);

  function cerrar() {
    if (saliendo) return;
    setSaliendo(true);
    respaldo.current = window.setTimeout(() => cerrarRef.current(), 700);
  }

  return (
    <Dialogo
      etiqueta={titulo}
      saliendo={saliendo}
      onCerrar={cerrar}
      onSalida={() => {
        if (respaldo.current !== null) window.clearTimeout(respaldo.current);
        cerrarRef.current();
      }}
      className="items-center justify-center bg-black/40 p-4"
    >
      <div
        className={`${
          saliendo ? "modal-panel-salida" : "modal-panel"
        } w-full max-w-md rounded-xl border border-ink-200 bg-surface p-5 shadow-xl`}
      >
        <div className="flex flex-col items-center py-3 text-center">
          <InsigniaExito tamano="lg" variante={variante} />
          <h3
            className="exito-aparece mt-3 text-sm font-semibold text-ink-900"
            style={{ animationDelay: "80ms" }}
          >
            {titulo}
          </h3>
          <p
            className="exito-aparece mt-1 text-[12px] text-ink-500"
            style={{ animationDelay: "140ms" }}
          >
            {detalle}
          </p>
          {autoCerrar ? null : (
            <Boton
              type="button"
              variant="ghost"
              size="sm"
              className="mt-4"
              onClick={cerrar}
            >
              Cerrar
            </Boton>
          )}
        </div>
      </div>
    </Dialogo>
  );
}
