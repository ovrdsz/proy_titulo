export interface RegistroAuditoria {
  id: number;
  created_at: string;
  usuario: number | null;
  usuario_nombre: string;
  usuario_rol: string;
  usuario_rol_label: string;
  accion: string;
  accion_label: string;
  entidad: string;
  entidad_id: string;
  detalle: string;
  metodo: string;
  ruta: string;
  estado_http: number | null;
}

export interface FiltrosAuditoria {
  q?: string;
  accion?: string;
  desde?: string;
  hasta?: string;
  page?: number | string;
  page_size?: number | string;
}

export interface PaginaAuditoria {
  registros: RegistroAuditoria[];
  total: number;
  pagina: number;
  totalPaginas: number;
}

export const TAMANO_AUDITORIA = 50;

export const ACCIONES_AUDITORIA = [
  { valor: "inicio_sesion", label: "Inició sesión" },
  { valor: "cierre_sesion", label: "Cerró sesión" },
  { valor: "ver_ticket", label: "Abrió un ticket" },
  { valor: "ver_ticket_publico", label: "Consultó por enlace público" },
  { valor: "crear_ticket", label: "Creó un ticket" },
  { valor: "modificar_ticket", label: "Modificó un ticket" },
  { valor: "registrar_actuacion", label: "Registró una actuación" },
  { valor: "conformidad", label: "Dio conformidad" },
  { valor: "cerrar_ticket", label: "Cerró un ticket" },
  { valor: "reabrir_ticket", label: "Reabrió un ticket" },
  { valor: "generar_enlace", label: "Generó un enlace" },
  { valor: "crear", label: "Creó un registro" },
  { valor: "modificar", label: "Modificó un registro" },
  { valor: "eliminar", label: "Eliminó un registro" },
  { valor: "exportar", label: "Exportó la auditoría" },
] as const;

const CLAVES_QUERY = [
  "q",
  "accion",
  "desde",
  "hasta",
  "page",
  "page_size",
] as const;

export function construirQueryAuditoria(filtros: FiltrosAuditoria): string {
  const params = new URLSearchParams();
  for (const clave of CLAVES_QUERY) {
    const valor = filtros[clave];
    if (valor !== undefined && String(valor).trim() !== "") {
      params.set(clave, String(valor));
    }
  }
  const query = params.toString();
  return query ? `?${query}` : "";
}

export function urlExportarAuditoria(filtros: FiltrosAuditoria): string {
  return `/api/admin/auditoria/exportar${construirQueryAuditoria({
    q: filtros.q,
    accion: filtros.accion,
    desde: filtros.desde,
    hasta: filtros.hasta,
  })}`;
}

export function etiquetaUsuarioAuditoria(registro: RegistroAuditoria): string {
  if (registro.usuario_nombre) return registro.usuario_nombre;
  return registro.accion === "ver_ticket_publico" ? "Acceso público" : "Sistema";
}

export function formatearFechaHoraAuditoria(valor: string): string {
  // DRF entrega el huso como "-0300"; se normaliza para que Date lo lea igual
  // en todos los motores de JavaScript.
  const fecha = new Date(valor.replace(/([+-]\d{2})(\d{2})$/, "$1:$2"));
  if (Number.isNaN(fecha.getTime())) return valor;
  return new Intl.DateTimeFormat("es-CL", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "America/Santiago",
  }).format(fecha);
}
