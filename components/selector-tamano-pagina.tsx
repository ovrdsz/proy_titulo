"use client";

import { useRouter } from "next/navigation";
import { Selector } from "@/components/ui/selector";
import { TAMANOS_PAGINA } from "@/lib/tickets";

/**
 * Cambia el tamaño de página navegando a la primera página, para no quedar
 * en un número de página que ya no existe con el nuevo tamaño.
 */
export function SelectorTamanoPagina({
  valor,
  base,
}: {
  valor: number;
  /** Ruta del listado con los filtros activos, sin `page` ni `page_size`. */
  base: string;
}) {
  const router = useRouter();

  return (
    <label className="flex items-center gap-2 whitespace-nowrap text-xs text-ink-500">
      Artículos por página:
      <span className="w-20">
        <Selector
          aria-label="Artículos por página"
          value={String(valor)}
          onChange={(evento) =>
            router.push(
              `${base}${base.includes("?") ? "&" : "?"}page_size=${evento.target.value}`,
            )
          }
          className="h-7 pr-7 text-xs"
        >
          {TAMANOS_PAGINA.map((tamano) => (
            <option key={tamano} value={tamano}>
              {tamano}
            </option>
          ))}
        </Selector>
      </span>
    </label>
  );
}
