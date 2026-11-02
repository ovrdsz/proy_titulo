import { IconoReloj } from "../iconos";
import { Chip } from "../ui/chip";

export function ChipVencimiento({ dias }: { dias: number }) {
  const cls =
    dias < 0
      ? "border-rojo-700 bg-rojo-700 text-white dark:border-rojo-300/70"
      : dias === 0
        ? "border-amarillo-100 bg-amarillo-50 text-amarillo"
        : "border-ink-200 bg-ink-50 text-ink-600";
  const label =
    dias < 0
      ? `Vencido hace ${-dias} ${-dias === 1 ? "día" : "días"}`
      : dias === 0
        ? "Vence hoy"
        : `Vence en ${dias} ${dias === 1 ? "día" : "días"}`;
  return (
    <Chip className={cls}>
      <IconoReloj className="h-3 w-3" />
      {label}
    </Chip>
  );
}
