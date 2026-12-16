import type { ReactNode } from "react";
import { IconoOjo } from "@/components/iconos";
import { EnlacePrivacidad } from "@/components/layout/enlace-privacidad";
import { Logo } from "@/components/logo";
import { Chip } from "@/components/ui/chip";

export default function ConsultaLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-paper">
      <header className="border-b border-ink-200/60 bg-surface/70 backdrop-blur">
        <div className="mx-auto flex h-14 w-full max-w-2xl items-center justify-between gap-3 px-4 sm:px-6">
          <Logo size="sm" />
          <Chip className="whitespace-normal border-verde-200 bg-verde-50 text-center text-verde-700">
            <IconoOjo className="h-3 w-3 shrink-0" />
            <span className="leading-tight">Consulta pública · solo lectura</span>
          </Chip>
        </div>
      </header>
      {children}
      <footer className="px-4 pb-5 pt-4 text-center">
        <EnlacePrivacidad />
      </footer>
    </div>
  );
}
