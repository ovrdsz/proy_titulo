import type { ReactNode } from "react";

export default function ImpresionLayout({ children }: { children: ReactNode }) {
  return (
    <div className="forzar-claro min-h-dvh bg-background text-foreground print:min-h-0 print:bg-white">
      {children}
    </div>
  );
}
