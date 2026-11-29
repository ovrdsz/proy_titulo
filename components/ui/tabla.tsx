"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

const sombraIzquierda =
  "shadow-[inset_14px_0_14px_-14px_rgba(18,24,16,0.28)]";
const sombraDerecha =
  "shadow-[inset_-14px_0_14px_-14px_rgba(18,24,16,0.28)]";

export function Tabla({
  children,
  fija = false,
}: {
  children: ReactNode;
  fija?: boolean;
}) {
  const contenedor = useRef<HTMLDivElement>(null);
  const [bordes, setBordes] = useState({ izquierda: false, derecha: false });

  useEffect(() => {
    const elemento = contenedor.current;
    if (!elemento) return;

    const evaluar = () => {
      const hayEspacioIzquierda = elemento.scrollLeft > 1;
      const hayEspacioDerecha =
        elemento.scrollLeft + elemento.clientWidth < elemento.scrollWidth - 1;
      setBordes({
        izquierda: hayEspacioIzquierda,
        derecha: hayEspacioDerecha,
      });
    };

    evaluar();
    elemento.addEventListener("scroll", evaluar, { passive: true });
    const observador = new ResizeObserver(evaluar);
    observador.observe(elemento);
    return () => {
      elemento.removeEventListener("scroll", evaluar);
      observador.disconnect();
    };
  }, []);

  const sombras = [
    bordes.izquierda ? sombraIzquierda : "",
    bordes.derecha ? sombraDerecha : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div
      ref={contenedor}
      className={`relative overflow-x-auto transition-shadow print:overflow-visible print:shadow-none ${sombras}`}
    >
      <table
        className={`w-full border-collapse text-sm ${fija ? "table-fixed" : ""}`}
      >
        {children}
      </table>
    </div>
  );
}

export function TablaCabecera({ children }: { children: ReactNode }) {
  return <thead className="bg-ink-50/70">{children}</thead>;
}

export function TablaEncabezado({
  children,
  className = "",
}: {
  children?: ReactNode;
  className?: string;
}) {
  return (
    <th
      scope="col"
      className={`whitespace-nowrap px-3 py-2.5 text-left text-xs font-bold uppercase tracking-[0.08em] text-ink-500 ${className}`}
    >
      {children}
    </th>
  );
}

export function TablaCuerpo({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <tbody className={`divide-y divide-ink-100 ${className}`}>
      {children}
    </tbody>
  );
}

export function TablaFila({
  children,
  className = "",
  ...props
}: React.ComponentProps<"tr">) {
  return (
    <tr
      className={`transition-colors hover:bg-ink-50 ${className}`}
      {...props}
    >
      {children}
    </tr>
  );
}

export function TablaCelda({
  children,
  className = "",
  colSpan,
  dataLabel,
  title,
}: {
  children?: ReactNode;
  className?: string;
  colSpan?: number;
  dataLabel?: string;
  title?: string;
}) {
  return (
    <td
      colSpan={colSpan}
      data-label={dataLabel}
      title={title}
      className={`whitespace-nowrap px-3 py-3 align-middle ${className}`}
    >
      {children}
    </td>
  );
}
