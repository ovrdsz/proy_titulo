import type { ButtonHTMLAttributes, ReactNode } from "react";

export type Variante = "primary" | "secondary" | "ghost" | "danger";
export type Tamano = "sm" | "md";

const variants: Record<Variante, string> = {
  primary:
    "border border-verde-700/15 bg-verde-600 text-white shadow-tarjeta hover:bg-verde-750",
  secondary:
    "border border-ink-300 bg-surface text-ink-800 shadow-tarjeta hover:border-ink-400 hover:bg-ink-50 hover:text-ink-900",
  ghost: "border border-transparent text-ink-600 hover:bg-ink-100/70 hover:text-ink-900",
  danger:
    "border border-red-700/15 bg-red-600 text-white shadow-tarjeta hover:bg-red-700 dark:border-red-800/40 dark:bg-red-800 dark:hover:bg-red-900",
};

const sizes: Record<Tamano, string> = {
  sm: "min-h-8 gap-1.5 rounded-lg px-3 py-1.5 text-xs",
  md: "min-h-10 gap-2 rounded-lg px-4 py-2 text-sm",
};

const base =
  "inline-flex items-center justify-center whitespace-nowrap font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-verde-600 focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:border-transparent disabled:bg-ink-200 disabled:text-ink-600 disabled:shadow-none disabled:opacity-100 active:scale-[0.97]";

export function clasesBoton({
  variant = "primary",
  size = "md",
  className = "",
}: {
  variant?: Variante;
  size?: Tamano;
  className?: string;
}) {
  return `${base} ${variants[variant]} ${sizes[size]} ${className}`;
}

interface BotonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variante;
  size?: Tamano;
  icon?: ReactNode;
}

export function Boton({
  variant,
  size,
  icon,
  className = "",
  type = "button",
  children,
  ...props
}: BotonProps) {
  return (
    <button
      type={type}
      className={clasesBoton({ variant, size, className })}
      {...props}
    >
      {icon}
      {children}
    </button>
  );
}
