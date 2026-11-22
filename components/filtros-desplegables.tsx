"use client";

import { useId, useState, type ReactNode } from "react";
import { IconoFiltro, IconoFlechaAbajo } from "@/components/iconos";
import { clasesBoton } from "@/components/ui/boton";

/**
 * Barra compacta con un botón "Filtrar" que despliega los campos de
 * búsqueda. Los campos se mantienen montados al cerrar el panel, por lo
 * que conservan sus valores por defecto y no se pierde lo escrito.
 */
export function FiltrosDesplegables({
  children,
  activos = 0,
  abiertoInicial = false,
  resumen,
  acciones,
  textoBoton = "Filtrar",
  textoBotonAbierto,
  botonPrimero = false,
}: {
  children: ReactNode;
  activos?: number;
  abiertoInicial?: boolean;
  resumen?: ReactNode;
  acciones?: ReactNode;
  textoBoton?: string;
  textoBotonAbierto?: string;
  botonPrimero?: boolean;
}) {
  const [abierto, setAbierto] = useState(abiertoInicial);
  const idPanel = useId();
  const etiquetaBoton =
    abierto && textoBotonAbierto ? textoBotonAbierto : textoBoton;
  const botonFiltros = (
    <button
      type="button"
      onClick={() => setAbierto((anterior) => !anterior)}
      aria-expanded={abierto}
      aria-controls={idPanel}
      aria-label={
        activos > 0 ? `${etiquetaBoton} (${activos} filtros activos)` : undefined
      }
      className={clasesBoton({ variant: "secondary", size: "md" })}
    >
      <IconoFiltro className="h-4 w-4 text-verde-700" />
      {etiquetaBoton}
      {activos > 0 ? (
        <span className="ml-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-verde-600 px-1.5 text-xs font-semibold tabular-nums text-white">
          {activos}
        </span>
      ) : null}
      <IconoFlechaAbajo
        className={`ml-0.5 h-3.5 w-3.5 text-ink-400 transition-transform duration-200 ${
          abierto ? "rotate-180" : ""
        }`}
      />
    </button>
  );

  return (
    <>
      <div
        className={`flex flex-wrap items-center gap-3 px-4 py-3 sm:px-5 ${
          resumen ? "justify-between" : "justify-end"
        }`}
      >
        {resumen ? (
          <div className="min-w-0 text-sm text-ink-500">{resumen}</div>
        ) : null}
        <div className="flex flex-wrap items-center gap-2">
          {botonPrimero ? botonFiltros : null}
          {acciones}
          {botonPrimero ? null : botonFiltros}
        </div>
      </div>
      <div
        id={idPanel}
        className={`filtros-panel ${abierto ? "filtros-panel-abierto" : ""}`}
        inert={!abierto}
      >
        <div className="min-h-0 overflow-hidden">
          <div className="border-t border-ink-100 px-4 pb-4 pt-4 sm:px-5 sm:pb-5">
            {children}
          </div>
        </div>
      </div>
    </>
  );
}
