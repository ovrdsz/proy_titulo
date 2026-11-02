import { Chip } from "../ui/chip";

const styles: Record<string, string> = {
  URGENTE: "border-rojo-700 bg-rojo-700 text-white dark:border-rojo-300/70",
  MUY_ALTA: "border-rojo-100 bg-rojo-50 text-rojo",
  ALTA: "border-amarillo-100 bg-amarillo-50 text-amarillo",
  NORMAL: "border-azul-100 bg-azul-50 text-azul",
  BAJA: "border-ink-200 bg-ink-50 text-ink-600",
};

const labels: Record<string, string> = {
  URGENTE: "URGENTE",
  MUY_ALTA: "MUY ALTA",
  ALTA: "ALTA",
  NORMAL: "NORMAL",
  BAJA: "BAJA",
};

export function EtiquetaPrioridad({ prioridad }: { prioridad: string }) {
  return (
    <Chip
      className={
        styles[prioridad] ?? "border-ink-200 bg-ink-50 text-ink-600"
      }
    >
      {labels[prioridad] ?? prioridad.replaceAll("_", " ")}
    </Chip>
  );
}
