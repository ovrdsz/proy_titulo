import { Chip } from "@/components/ui/chip";
import type { Contrato } from "@/lib/datos/tipos";

export function EtiquetaVigencia({ contrato }: { contrato: Contrato }) {
  const texto = contrato.vigente
    ? "VIGENTE"
    : contrato.pendiente
      ? "PENDIENTE DE INICIO"
      : "TERMINADO";

  return (
    <Chip
      className={
        contrato.vigente
          ? "border-verde-100 bg-verde-50 text-verde"
          : "border-ink-200 bg-ink-100 text-ink-600"
      }
    >
      <span
        className={`h-1.5 w-1.5 shrink-0 rounded-full ${
          contrato.vigente ? "bg-verde" : "bg-ink-400"
        }`}
      />
      <span>{texto}</span>
    </Chip>
  );
}
