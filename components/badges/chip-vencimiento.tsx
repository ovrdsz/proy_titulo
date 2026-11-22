import { Chip } from "../ui/chip";

export function ChipVencimiento({ dias }: { dias: number }) {
  // El rojo sólido queda reservado para la prioridad urgente y el vencimiento del día.
  const cls =
    dias < 0
      ? "border-rojo-100 bg-rojo-50 text-rojo"
      : dias === 0
        ? "border-rojo-700 bg-rojo-700 text-white dark:border-rojo-300/70"
        : "border-ink-200 bg-ink-50 text-ink-600";
  const label =
    dias < 0
      ? `Vencido hace ${-dias} ${-dias === 1 ? "día" : "días"}`
      : dias === 0
        ? "Vence hoy"
        : `Vence en ${dias} ${dias === 1 ? "día" : "días"}`;
  return (
    <Chip className={cls}>
      <span
        aria-hidden="true"
        className="h-1.5 w-1.5 shrink-0 rounded-full bg-current"
      />
      {label}
    </Chip>
  );
}
