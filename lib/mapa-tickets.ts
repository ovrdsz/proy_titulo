import { ESTADOS } from "./datos/catalogos";
import type { TicketEstado } from "./datos/tipos";

/** Ticket reducido a lo que necesita el mapa: sin fotos, bitácora ni contrato. */
export interface TicketMapa {
  codigo: string;
  empresa: string;
  area: string;
  estado: TicketEstado;
  prioridad: string;
  sector: string;
  direccion: string;
  diasRestantes: number | null;
  latitud: number | null;
  longitud: number | null;
}

export type TicketUbicado = TicketMapa & {
  latitud: number;
  longitud: number;
};

export interface FiltroMapa {
  estado?: string;
  busqueda?: string;
}

/** Colores por estado, con las variables de tema que ya usa el resto del panel. */
export const COLOR_ESTADO_MAPA: Record<TicketEstado, string> = {
  ABIERTO: "var(--color-azul)",
  RESPONDIDO: "var(--color-amarillo)",
  REQUIERE_NUEVA_SUBSANACION: "var(--color-rojo)",
  VENCIDO: "var(--color-red-700)",
  SUBSANADO_CONFORME: "var(--color-verde)",
  CERRADO: "var(--color-ink-400)",
};

export const LEYENDA_MAPA = ESTADOS.map((estado) => ({
  estado,
  color: COLOR_ESTADO_MAPA[estado],
}));

export function esUbicado(ticket: TicketMapa): ticket is TicketUbicado {
  return ticket.latitud !== null && ticket.longitud !== null;
}

export function filtrarTicketsMapa(
  tickets: TicketMapa[],
  filtro: FiltroMapa = {},
): TicketMapa[] {
  const estado = filtro.estado?.trim();
  const texto = filtro.busqueda?.trim().toLowerCase();

  return tickets.filter((ticket) => {
    if (estado && ticket.estado !== estado) return false;
    if (!texto) return true;
    return `${ticket.codigo} ${ticket.empresa} ${ticket.direccion} ${ticket.sector}`
      .toLowerCase()
      .includes(texto);
  });
}

export function contarEstadosMapa(
  tickets: TicketMapa[],
): Record<TicketEstado, number> {
  return Object.fromEntries(
    ESTADOS.map((estado) => [
      estado,
      tickets.filter((ticket) => ticket.estado === estado).length,
    ]),
  ) as Record<TicketEstado, number>;
}

export function ticketsSinUbicacion(tickets: TicketMapa[]): TicketMapa[] {
  return tickets.filter((ticket) => !esUbicado(ticket));
}
