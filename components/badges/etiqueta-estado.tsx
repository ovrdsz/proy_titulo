import { ESTADO_LABEL, type TicketEstado } from "@/lib/datos";
import { Chip } from "../ui/chip";

const styles: Record<TicketEstado, { chip: string; dot: string }> = {
  ABIERTO: { chip: "border-azul-100 bg-azul-50 text-azul", dot: "bg-azul" },
  RESPONDIDO: {
    chip: "border-amarillo-100 bg-amarillo-50 text-amarillo",
    dot: "bg-amarillo",
  },
  REQUIERE_NUEVA_SUBSANACION: {
    chip: "border-rojo-100 bg-rojo-50 text-rojo",
    dot: "bg-rojo",
  },
  VENCIDO: {
    chip: "border-rojo-700 bg-rojo-700 text-white dark:border-rojo-300/70",
    dot: "bg-white",
  },
  SUBSANADO_CONFORME: {
    chip: "border-verde-100 bg-verde-50 text-verde",
    dot: "bg-verde",
  },
  CERRADO: { chip: "border-ink-200 bg-ink-100 text-ink-600", dot: "bg-ink-400" },
};

export function EtiquetaEstado({
  estado,
  className = "",
}: {
  estado: TicketEstado;
  className?: string;
}) {
  const s = styles[estado];
  return (
    <Chip className={`${s.chip} ${className}`.trim()}>
      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${s.dot}`} />
      <span>{ESTADO_LABEL[estado]}</span>
    </Chip>
  );
}

export function PuntoEstado({ estado }: { estado: TicketEstado }) {
  return <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${styles[estado].dot}`} />;
}
