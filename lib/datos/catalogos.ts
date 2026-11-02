import type { TicketEstado } from "./tipos";

export const ESTADO_LABEL: Record<TicketEstado, string> = {
  ABIERTO: "ABIERTO",
  RESPONDIDO: "RESPONDIDO",
  REQUIERE_NUEVA_SUBSANACION: "REQUIERE NUEVA SUBSANACIÓN",
  VENCIDO: "VENCIDO",
  SUBSANADO_CONFORME: "SUBSANADO CONFORME",
  CERRADO: "CERRADO",
};

export const ESTADOS: TicketEstado[] = [
  "ABIERTO",
  "RESPONDIDO",
  "REQUIERE_NUEVA_SUBSANACION",
  "VENCIDO",
  "SUBSANADO_CONFORME",
  "CERRADO",
];

export const CREADORES = [
  "Carolina Vega",
  "Jorge Paredes",
  "Marcela Ríos",
  "Rodrigo Salas",
  "Daniela Fuentes",
];
