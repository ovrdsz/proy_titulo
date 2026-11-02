import type { ReactNode } from "react";

export function Chip({
  className = "",
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  const espaciado = className.includes("whitespace-")
    ? ""
    : "whitespace-nowrap";
  return (
    <span
      className={`inline-flex items-center gap-1.5 ${espaciado} rounded-md border px-2 py-0.5 text-[11px] font-medium leading-4 ${className}`}
    >
      {children}
    </span>
  );
}
