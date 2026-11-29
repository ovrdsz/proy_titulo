"use client";

import { useRouter } from "next/navigation";
import type { KeyboardEvent, ReactNode } from "react";
import { TablaFila } from "@/components/ui/tabla";

type FilaCliqueableProps = {
  href: string;
  label: string;
  children: ReactNode;
  className?: string;
};

export function FilaCliqueable({
  href,
  label,
  children,
  className = "",
}: FilaCliqueableProps) {
  const router = useRouter();

  const navegar = () => router.push(href);

  const manejarTecla = (e: KeyboardEvent<HTMLTableRowElement>) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      navegar();
    }
  };

  return (
    <TablaFila
      role="link"
      tabIndex={0}
      aria-label={label}
      className={`cursor-pointer transition-colors hover:bg-ink-100 focus:bg-ink-100 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-verde-600 ${className}`}
      onClick={navegar}
      onKeyDown={manejarTecla}
    >
      {children}
    </TablaFila>
  );
}
