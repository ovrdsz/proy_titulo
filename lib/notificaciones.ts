import type { TicketEstado } from "./datos/tipos";
import { formatearRelativo } from "./tickets";

export type TipoNotificacion =
  | "CREACION"
  | "RESPUESTA"
  | "COMENTARIO"
  | "SOLICITUD_SUBSANACION"
  | "CONFORMIDAD"
  | "CIERRE"
  | "REAPERTURA"
  | "EDICION"
  | "VENCIMIENTO"
  | "ACTUALIZACION_CONTRATO"
  | "POR_VENCER_CONTRATO"
  | "VENCIMIENTO_CONTRATO";

export interface NotificacionDTO {
  id: number;
  tipo: TipoNotificacion;
  texto: string;
  leida: boolean;
  fecha_creacion: string;
  ticket: { codigo: string; estado: TicketEstado } | null;
  contrato?: { codigo: string; nombre: string } | null;
}

export interface PaginaNotificacionesDTO {
  count: number;
  next: string | null;
  previous: string | null;
  no_leidas: number;
  results: NotificacionDTO[];
}

export interface NotificacionResumen {
  id: number;
  tipo: TipoNotificacion;
  codigo: string;
  href: string;
  texto: string;
  leida: boolean;
  cuando: string;
}

export interface ResumenNotificaciones {
  noLeidas: number;
  total: number;
  notificaciones: NotificacionResumen[];
}

export const PUNTO_NOTIFICACION: Record<TipoNotificacion, string> = {
  CREACION: "bg-azul",
  RESPUESTA: "bg-amarillo",
  COMENTARIO: "bg-ink-400",
  SOLICITUD_SUBSANACION: "bg-rojo",
  CONFORMIDAD: "bg-verde",
  CIERRE: "bg-verde",
  REAPERTURA: "bg-azul",
  EDICION: "bg-azul",
  VENCIMIENTO: "bg-rojo",
  ACTUALIZACION_CONTRATO: "bg-azul",
  POR_VENCER_CONTRATO: "bg-amarillo",
  VENCIMIENTO_CONTRATO: "bg-rojo",
};

export const TITULO_NOTIFICACION: Record<TipoNotificacion, string> = {
  CREACION: "Observación creada",
  RESPUESTA: "Respuesta recibida",
  COMENTARIO: "Nuevo comentario",
  SOLICITUD_SUBSANACION: "Nueva subsanación solicitada",
  CONFORMIDAD: "Conformidad declarada",
  CIERRE: "Ticket cerrado",
  REAPERTURA: "Ticket reabierto",
  EDICION: "Ticket editado",
  VENCIMIENTO: "Plazo vencido",
  ACTUALIZACION_CONTRATO: "Contrato actualizado",
  POR_VENCER_CONTRATO: "Contrato por vencer",
  VENCIMIENTO_CONTRATO: "Contrato vencido",
};

export function mapearNotificacion(
  dto: NotificacionDTO,
  ahora: Date = new Date(),
): NotificacionResumen {
  const codigo = dto.ticket?.codigo ?? dto.contrato?.codigo ?? "";
  const href = dto.ticket
    ? `/tickets/${encodeURIComponent(dto.ticket.codigo)}`
    : dto.contrato
      ? `/contratos/${encodeURIComponent(dto.contrato.codigo)}`
      : "/dashboard";

  return {
    id: dto.id,
    tipo: dto.tipo,
    codigo,
    href,
    texto: dto.texto,
    leida: dto.leida,
    cuando: formatearRelativo(dto.fecha_creacion, ahora),
  };
}

export function resumirNotificaciones(
  pagina: PaginaNotificacionesDTO,
  ahora: Date = new Date(),
): ResumenNotificaciones {
  return {
    noLeidas: pagina.no_leidas,
    total: pagina.count,
    notificaciones: pagina.results.map((dto) => mapearNotificacion(dto, ahora)),
  };
}

// El sondeo trae solo la primera página: se refresca esa y se conservan las
// notificaciones ya cargadas más abajo, para no perder el scroll.
export function fusionarPrimeraPagina(
  actuales: NotificacionResumen[],
  nuevas: NotificacionResumen[],
): NotificacionResumen[] {
  const refrescadas = new Set(nuevas.map((n) => n.id));
  const anteriores = actuales.filter((n) => !refrescadas.has(n.id));
  return [...nuevas, ...anteriores];
}

// Al pedir la página siguiente solo se anexan las notificaciones nuevas,
// evitando duplicados por id.
export function anexarPagina(
  actuales: NotificacionResumen[],
  nuevas: NotificacionResumen[],
): NotificacionResumen[] {
  const cargadas = new Set(actuales.map((n) => n.id));
  return [...actuales, ...nuevas.filter((n) => !cargadas.has(n.id))];
}

export function formatearContador(noLeidas: number): string {
  if (noLeidas <= 0) return "";
  return noLeidas > 9 ? "9+" : String(noLeidas);
}
