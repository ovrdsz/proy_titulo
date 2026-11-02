"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/* La animación de entrada (.pagina-entrada) debe reiniciarse en cada
 * navegación entre páginas, incluidas las que cambian solo un segmento
 * profundo (listado → detalle, o listado → formulario dentro de la misma
 * sección). El template automático de Next.js se remuenta únicamente cuando
 * cambia el segmento al que pertenece, por lo que /tickets → /tickets/nuevo
 * quedaba estático. Aquí fijamos la key con la ruta completa para forzar el
 * remount del contenido en cada pathname distinto; los cambios de query
 * (filtros, paginación) no reaniman. */
export default function Template({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  return (
    <div key={pathname} className="pagina-entrada">
      {children}
    </div>
  );
}
