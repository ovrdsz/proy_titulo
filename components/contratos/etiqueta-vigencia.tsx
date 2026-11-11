import { Chip } from "@/components/ui/chip";
import type { Contrato } from "@/lib/datos/tipos";

export function EtiquetaVigencia({ contrato }: { contrato: Contrato }) {
  const texto = contrato.vigente
    ? "Vigente"
    : contrato.pendiente
      ? "Pendiente de inicio"
      : "Terminado";

  return (
    <Chip
      className={
        contrato.vigente
          ? "border-verde-200 bg-verde-50 text-verde-700 font-semibold"
          : "border-ink-200 bg-ink-50 text-ink-500 font-medium"
      }
    >
      {texto}
    </Chip>
  );
}
