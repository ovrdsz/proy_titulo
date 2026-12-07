export type TicketEstado =
  | "ABIERTO"
  | "RESPONDIDO"
  | "REQUIERE_NUEVA_SUBSANACION"
  | "VENCIDO"
  | "SUBSANADO_CONFORME"
  | "CERRADO";

export type CargoMunicipal = "ADMINISTRADOR" | "DIRECTOR" | "INSPECTOR";

export interface ConstanciaCierre {
  quien: string;
  cuando: string;
  comentario: string;
}

export interface Ticket {
  codigo: string;
  numero: number;
  empresa: string;
  area: string;
  supervisor: string;
  creador: string;
  responsable?: string;
  responsableId?: number;
  estado: TicketEstado;
  prioridad: string;
  fechaCreacion: string;
  horaCreacion: string;
  fechaVencimiento: string;
  fechaVencimientoOriginal?: string;
  fechaCierre: string | null;
  plazoDias: number;
  diasRestantes: number | null;
  direccion: string;
  sector: string;
  referencia: string;
  coordenadas: string;
  descripcion: string;
  contrato: string;
  constanciaCierre?: ConstanciaCierre;
}

export type TipoEvento =
  | "CREACION"
  | "RESPUESTA"
  | "COMENTARIO"
  | "SOLICITUD_SUBSANACION"
  | "CONFORMIDAD"
  | "CIERRE"
  | "REAPERTURA"
  | "EDICION"
  | "VENCIMIENTO";

export interface FotoTicket {
  id: number;
  nombre: string;
  url: string;
}

export interface AdjuntoTicket {
  id: number;
  nombre: string;
  tamano: number;
  url: string;
}

export interface EventoBitacora {
  id: number;
  tipo: TipoEvento;
  autor: string;
  rol: string;
  fecha: string;
  hora: string;
  texto?: string;
  fotos?: string[];
  galeria?: FotoTicket[];
  adjuntos?: AdjuntoTicket[];
  estadoDesde?: TicketEstado;
  estadoHasta?: TicketEstado;
}

export interface Contrato {
  codigo: string;
  idLicitacion: string;
  nombre: string;
  rutEmpresa: string;
  empresa: string;
  supervisoresEmpresa?: SupervisorEmpresa[];
  fechaInicio: string;
  fechaTermino: string;
  diaRespuestaTicket: number;
  fechaTerminoISO?: string;
  pendiente?: boolean;
  vigente: boolean;
  montoActual: number | null;
  ordenesCompra: OrdenCompra[];
  historialMontos: CambioMontoContrato[];
}

export interface CambioMontoContrato {
  montoAnterior: number | null;
  montoNuevo: number;
  motivo: string;
  usuario: string;
  fecha: string;
}

export interface SupervisorEmpresa {
  id: number;
  nombre: string;
  rut?: string | null;
  correo?: string;
}

export interface OrdenCompra {
  codigo: string;
  monto: number;
  fecha: string;
}

export interface SegmentoDistribucion {
  label: string;
  valor: number;
  color: string;
}

export interface IndicadorMensual {
  mes: string;
  valor: number;
}
