import Link from "next/link";
import type { ReactNode } from "react";
import { IconoFlechaDerecha } from "./iconos";
import { Tarjeta } from "./ui/tarjeta";

type Tono = "default" | "verde" | "rojo" | "amarillo" | "azul" | "violeta";

const valueTones: Record<Tono, string> = {
  default: "text-ink-900",
  verde: "text-verde",
  rojo: "text-rojo",
  amarillo: "text-amarillo",
  azul: "text-azul",
  violeta: "text-violeta",
};

const iconTones: Record<Tono, string> = {
  default: "bg-ink-100 text-ink-600",
  verde: "bg-verde-50 text-verde",
  rojo: "bg-rojo-50 text-rojo",
  amarillo: "bg-amarillo-50 text-amarillo",
  azul: "bg-azul-50 text-azul",
  violeta: "bg-violeta-50 text-violeta",
};

export function TarjetaIndicador({
  label,
  value,
  detail,
  icon,
  tone = "default",
  size = "lg",
  href,
}: {
  label: string;
  value: string;
  detail?: ReactNode;
  icon?: ReactNode;
  tone?: Tono;
  size?: "lg" | "sm";
  /** Si se indica, toda la tarjeta lleva al listado con ese filtro. */
  href?: string;
}) {
  const tarjeta = (
    <Tarjeta
      className={`flex h-full flex-col p-5 shadow-tarjeta transition-all ${
        href
          ? "group-hover:-translate-y-1 group-hover:border-verde-300 group-hover:shadow-panel"
          : ""
      }`}
    >
      <div className="flex flex-1 flex-col">
        {/* Dos líneas reservadas: el número queda a la misma altura en todas
            las tarjetas aunque una etiqueta ocupe un solo renglón. */}
        <p className="min-h-10 text-[11px] font-semibold uppercase leading-4 tracking-[0.04em] text-ink-400 break-words sm:text-xs sm:leading-5 sm:tracking-[0.08em]">
          {label}
        </p>
        {/* El ícono va junto al número para dejar todo el ancho a la etiqueta
            en la grilla de dos columnas del teléfono. */}
        <div className="flex items-end justify-between gap-3">
          <p
            className={`pt-2 font-extrabold leading-none tracking-tight tabular-nums ${valueTones[tone]} ${
              size === "lg" ? "text-4xl" : "text-2xl"
            }`}
          >
            {value}
          </p>
          {icon ? (
            <div
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${iconTones[tone]}`}
            >
              {icon}
            </div>
          ) : null}
        </div>
        {detail ? (
          <div className="mt-2.5 text-xs text-ink-500">{detail}</div>
        ) : null}
      </div>
      {href ? (
        <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-verde-700">
          Ver tickets
          <IconoFlechaDerecha className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
        </span>
      ) : null}
    </Tarjeta>
  );

  if (!href) return tarjeta;

  return (
    <Link
      href={href}
      className="group block h-full rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-verde-600 focus-visible:ring-offset-2"
    >
      {tarjeta}
    </Link>
  );
}
