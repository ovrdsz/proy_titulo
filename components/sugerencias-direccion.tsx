"use client";

import type { SugerenciaBusqueda } from "@/lib/geocodificacion";

interface Props {
  sugerencias: SugerenciaBusqueda[];
  buscando: boolean;
  onElegir: (sugerencia: SugerenciaBusqueda) => void;
}

export function SugerenciasDireccion({
  sugerencias,
  buscando,
  onElegir,
}: Props) {
  if (!buscando && sugerencias.length === 0) return null;

  return (
    <div className="overflow-hidden rounded-lg border border-ink-200/80 bg-surface shadow-sm">
      {buscando ? (
        <p role="status" className="px-3 py-2 text-xs font-medium text-ink-500">
          Buscando direcciones…
        </p>
      ) : (
        <ul
          aria-label="Sugerencias de dirección"
          className="max-h-52 overflow-y-auto p-1"
        >
          {sugerencias.map((sugerencia) => (
            <li key={sugerencia.id}>
              <button
                type="button"
                onClick={() => onElegir(sugerencia)}
                className="flex w-full flex-col gap-0.5 rounded-md px-2.5 py-2 text-left transition-colors hover:bg-ink-50 focus-visible:bg-ink-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-verde-600"
              >
                <span className="line-clamp-2 text-sm font-medium text-ink-800">
                  {sugerencia.etiqueta}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <p className="border-t border-ink-100 px-3 py-1.5 text-xs text-ink-400">
        © Colaboradores de OpenStreetMap
      </p>
    </div>
  );
}
