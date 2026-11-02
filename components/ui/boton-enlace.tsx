import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

import { clasesBoton, type Tamano, type Variante } from "./boton";

export interface BotonEnlaceProps extends ComponentProps<typeof Link> {
  variant?: Variante;
  size?: Tamano;
  icon?: ReactNode;
}

/** Enlace con apariencia y tamaños del Boton.
 *
 * Reemplaza el patrón `<Boton><Link …>…</Link></Boton>`: allí el `<a>`
 * solo cubría el texto y un clic en el ícono o en el margen del botón no
 * navegable no hacía nada. Aquí todo el área de clic es el enlace. */
export function BotonEnlace({
  variant = "primary",
  size = "md",
  icon,
  className = "",
  children,
  ...props
}: BotonEnlaceProps) {
  return (
    <Link className={clasesBoton({ variant, size, className })} {...props}>
      {icon}
      {children}
    </Link>
  );
}
