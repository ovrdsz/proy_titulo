import type {
  AdjuntoTicket,
  CargoMunicipal,
  ConstanciaCierre,
  Contrato,
  EventoBitacora,
  FotoTicket,
  IndicadorMensual,
  Ticket,
  TicketEstado,
  SupervisorEmpresa,
  TipoEvento,
} from "./datos/tipos";
import { mapearContrato, type ContratoDTO } from "./contratos";

export type { AdjuntoTicket, FotoTicket };

export interface FotoTicketDTO {
  id: number;
  nombre_original: string;
  tamano: number;
  orden: number;
  archivo: string;
}

export interface AdjuntoTicketDTO {
  id: number;
  nombre_original: string;
  tamano: number;
  orden: number;
  tipo: string;
  archivo: string;
}

export interface UsuarioResumenDTO {
  id: number;
  nombre: string;
  rut: string | null;
}

export interface EmpresaResumenDTO {
  rut: string;
  nombre: string;
}

export interface AutorActuacionDTO {
  id: number;
  nombre: string;
  rut: string | null;
  rol: "MUNICIPAL" | "EMPRESA";
  cargo?: CargoMunicipal | "";
  empresa: string | null;
}

export interface ActuacionDTO {
  id: number;
  tipo: TipoEvento;
  autor: AutorActuacionDTO | null;
  texto: string;
  estado_desde: TicketEstado | "";
  estado_hasta: TicketEstado | "";
  fecha_creacion: string;
  fotos: FotoTicketDTO[];
  adjuntos?: AdjuntoTicketDTO[];
}

export interface ActuacionRecienteDTO extends ActuacionDTO {
  ticket: { codigo: string; estado: TicketEstado };
}

export interface PaginaActuacionesDTO {
  count: number;
  next: string | null;
  previous: string | null;
  results: ActuacionRecienteDTO[];
}

export interface ActividadReciente {
  id: number;
  codigo: string;
  estado: TicketEstado;
  texto: string;
  cuando: string;
}

export interface TicketDTO {
  id: number;
  codigo: string;
  numero: number;
  anio: number;
  estado: TicketEstado;
  prioridad: string;
  empresa: EmpresaResumenDTO;
  contrato: string;
  contrato_detalle?: ContratoDTO | null;
  area: string;
  supervisor: UsuarioResumenDTO;
  responsable?: UsuarioResumenDTO | null;
  supervisores_empresa?: SupervisorEmpresa[];
  respondido_por?: UsuarioResumenDTO[];
  fecha_observacion: string;
  descripcion: string;
  plazo_dias: number;
  fecha_vencimiento: string;
  fecha_vencimiento_original?: string | null;
  fecha_creacion: string;
  fecha_cierre: string | null;
  direccion: string;
  sector: string;
  referencia: string;
  coordenadas: string;
  creador: UsuarioResumenDTO;
  fotos?: FotoTicketDTO[];
  adjuntos?: AdjuntoTicketDTO[];
  actuaciones?: ActuacionDTO[];
  puede_participar?: boolean;
  puede_editar?: boolean;
  acciones_permitidas?: string[];
  dias_maximos_postergacion?: number;
}

export interface PaginaTicketsDTO {
  count: number;
  next: string | null;
  previous: string | null;
  results: TicketDTO[];
}

export interface TicketConFotos extends Ticket {
  supervisoresEmpresa?: SupervisorEmpresa[];
  respondidoPor?: UsuarioResumenDTO[];
  puedeParticipar?: boolean;
  puedeEditar?: boolean;
  accionesPermitidas?: string[];
  diasMaximosPostergacion?: number;
  empresaRut?: string;
  fechaObservacion?: string;
  fotos?: FotoTicket[];
  adjuntos?: AdjuntoTicket[];
  actuaciones?: EventoBitacora[];
  creadorId?: number;
  contratoDetalle?: Contrato;
}

export interface FiltrosTickets {
  q?: string;
  codigo?: string;
  empresa?: string;
  contrato?: string;
  area?: string;
  supervisor?: string;
  creador?: string;
  estado?: string;
  prioridad?: string;
  /** Atajos del dashboard: "1" para todo el periodo / sólo vencidos / no cerrados. */
  todo?: string;
  vencidos?: string;
  abiertos?: string;
  fecha_desde?: string;
  fecha_hasta?: string;
  vencimiento_desde?: string;
  vencimiento_hasta?: string;
  cierre_desde?: string;
  cierre_hasta?: string;
  page?: string | number;
  page_size?: string | number;
}

export interface PaginaTickets {
  tickets: TicketConFotos[];
  total: number;
  pagina: number;
  totalPaginas: number;
}

const MESES = [
  "ene",
  "feb",
  "mar",
  "abr",
  "may",
  "jun",
  "jul",
  "ago",
  "sep",
  "oct",
  "nov",
  "dic",
];

const SOLO_FECHA = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Normaliza una fecha de filtro; descarta valores que no sean `YYYY-MM-DD`. */
function fechaValida(valor?: string): string | undefined {
  const texto = valor?.trim();
  const partes = texto ? SOLO_FECHA.exec(texto) : null;
  if (!partes) return undefined;

  const [anio, mes, dia] = partes.slice(1).map(Number);
  const fecha = new Date(Date.UTC(anio, mes - 1, dia));
  return fecha.getUTCFullYear() === anio &&
    fecha.getUTCMonth() === mes - 1 &&
    fecha.getUTCDate() === dia
    ? texto
    : undefined;
}

const FORMATO_SANTIAGO = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Santiago",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

function partesEnSantiago(fecha: Date): Record<string, string> {
  const partes: Record<string, string> = {};
  for (const parte of FORMATO_SANTIAGO.formatToParts(fecha)) {
    if (parte.type !== "literal") partes[parte.type] = parte.value;
  }
  return partes;
}

export function formatearFecha(valor: string): string {
  const soloFecha = SOLO_FECHA.exec(valor);
  if (soloFecha) {
    return `${soloFecha[3]}-${soloFecha[2]}-${soloFecha[1]}`;
  }

  const partes = partesEnSantiago(new Date(valor));
  return `${partes.day}-${partes.month}-${partes.year}`;
}

export function formatearHora(valor: string): string {
  const partes = partesEnSantiago(new Date(valor));
  return `${partes.hour}:${partes.minute}`;
}

export function hoyEnSantiago(ahora: Date = new Date()): Date {
  const partes = partesEnSantiago(ahora);
  return new Date(
    Number(partes.year),
    Number(partes.month) - 1,
    Number(partes.day),
  );
}

function contarDiasHabiles(desde: Date, hasta: Date): number {
  let dias = 0;
  const cursor = new Date(desde);
  while (cursor < hasta) {
    cursor.setDate(cursor.getDate() + 1);
    const dia = cursor.getDay();
    if (dia !== 0 && dia !== 6) dias += 1;
  }
  return dias;
}

export function calcularDiasRestantes(
  fechaVencimiento: string,
  hoy: Date,
): number {
  const soloFecha = SOLO_FECHA.exec(fechaVencimiento);
  if (!soloFecha) return 0;

  const vencimiento = new Date(
    Number(soloFecha[1]),
    Number(soloFecha[2]) - 1,
    Number(soloFecha[3]),
  );
  const base = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());

  if (vencimiento.getTime() === base.getTime()) return 0;
  if (vencimiento > base) return contarDiasHabiles(base, vencimiento);
  return -contarDiasHabiles(vencimiento, base);
}

export const ESTADOS_TODOS: TicketEstado[] = [
  "ABIERTO",
  "RESPONDIDO",
  "REQUIERE_NUEVA_SUBSANACION",
  "VENCIDO",
  "SUBSANADO_CONFORME",
  "CERRADO",
];

export const ESTADOS_CERRADOS: TicketEstado[] = [
  "SUBSANADO_CONFORME",
  "CERRADO",
];

const CARGO_LABEL: Record<CargoMunicipal, string> = {
  ADMINISTRADOR: "Administrador",
  DIRECTOR: "Director",
  INSPECTOR: "Usuario municipal",
};

export function mapearAdjunto(dto: AdjuntoTicketDTO): AdjuntoTicket {
  return {
    id: dto.id,
    nombre: dto.nombre_original,
    tamano: dto.tamano,
    url: dto.archivo,
  };
}

export function mapearActuacion(dto: ActuacionDTO): EventoBitacora {
  const autor = dto.autor;

  return {
    id: dto.id,
    tipo: dto.tipo,
    autor: autor?.nombre ?? "Sistema",
    rol: autor
      ? autor.rol === "EMPRESA"
        ? `Supervisor · ${autor.empresa ?? ""}`.trim()
        : (autor.cargo && CARGO_LABEL[autor.cargo]) || "Usuario municipal"
      : "Automático",
    fecha: formatearFecha(dto.fecha_creacion),
    hora: formatearHora(dto.fecha_creacion),
    texto: dto.texto || undefined,
    fotos: dto.fotos.map((foto) => foto.nombre_original),
    galeria: dto.fotos.map((foto) => ({
      id: foto.id,
      nombre: foto.nombre_original,
      url: foto.archivo,
    })),
    adjuntos: (dto.adjuntos ?? []).map(mapearAdjunto),
    estadoDesde: dto.estado_desde || undefined,
    estadoHasta: dto.estado_hasta || undefined,
  };
}

function derivarConstancia(dto: TicketDTO): ConstanciaCierre | undefined {
  if (!dto.fecha_cierre) return undefined;

  const actuaciones = dto.actuaciones ?? [];
  const indiceCierre = actuaciones
    .map((actuacion) => actuacion.tipo)
    .lastIndexOf("CIERRE");
  if (indiceCierre === -1) return undefined;

  const cierre = actuaciones[indiceCierre];
  const conformidad = [...actuaciones.slice(0, indiceCierre)]
    .reverse()
    .find((actuacion) => actuacion.tipo === "CONFORMIDAD");

  return {
    quien: conformidad?.autor?.nombre ?? "—",
    cuando: `${formatearFecha(cierre.fecha_creacion)} · ${formatearHora(cierre.fecha_creacion)}`,
    comentario: cierre.texto || conformidad?.texto || "",
  };
}

export function mapearTicket(
  dto: TicketDTO,
  hoy: Date = hoyEnSantiago(),
): TicketConFotos {
  const cerrado = ESTADOS_CERRADOS.includes(dto.estado);

  return {
    codigo: dto.codigo,
    numero: dto.numero,
    empresa: dto.empresa.nombre,
    area: dto.area,
    supervisor: dto.supervisores_empresa === undefined ? dto.supervisor.nombre : dto.supervisores_empresa.map((s) => s.nombre).join(", ") || "Sin supervisores activos",
    supervisoresEmpresa: dto.supervisores_empresa ?? [],
    respondidoPor: dto.respondido_por ?? [],
    creador: dto.creador.nombre,
    creadorId: dto.creador.id,
    responsable: dto.responsable?.nombre ?? dto.creador.nombre,
    responsableId: dto.responsable?.id ?? dto.creador.id,
    puedeParticipar: dto.puede_participar ?? false,
    puedeEditar: dto.puede_editar ?? false,
    accionesPermitidas: dto.acciones_permitidas ?? [],
    diasMaximosPostergacion: dto.dias_maximos_postergacion,
    empresaRut: dto.empresa.rut,
    fechaObservacion: dto.fecha_observacion,
    estado: dto.estado,
    prioridad: dto.prioridad,
    fechaCreacion: formatearFecha(dto.fecha_creacion),
    horaCreacion: formatearHora(dto.fecha_creacion),
    fechaVencimiento: formatearFecha(dto.fecha_vencimiento),
    fechaVencimientoOriginal: dto.fecha_vencimiento_original
      ? formatearFecha(dto.fecha_vencimiento_original)
      : undefined,
    fechaCierre: dto.fecha_cierre ? formatearFecha(dto.fecha_cierre) : null,
    plazoDias: dto.plazo_dias,
    diasRestantes: cerrado
      ? null
      : calcularDiasRestantes(dto.fecha_vencimiento, hoy),
    direccion: dto.direccion,
    sector: dto.sector,
    referencia: dto.referencia,
    coordenadas: dto.coordenadas,
    descripcion: dto.descripcion,
    contrato: dto.contrato,
    contratoDetalle: dto.contrato_detalle
      ? mapearContrato(dto.contrato_detalle)
      : undefined,
    fotos: (dto.fotos ?? []).map((foto) => ({
      id: foto.id,
      nombre: foto.nombre_original,
      url: foto.archivo,
    })),
    adjuntos: (dto.adjuntos ?? []).map(mapearAdjunto),
    actuaciones: (dto.actuaciones ?? []).map(mapearActuacion),
    constanciaCierre: derivarConstancia(dto),
  };
}

export function construirQueryTickets(filtros: FiltrosTickets): string {
  const params = new URLSearchParams();

  for (const [clave, valor] of Object.entries(filtros)) {
    if (valor === undefined || valor === null) continue;
    const texto = String(valor).trim();
    if (texto === "") continue;
    params.set(clave, texto);
  }

  const query = params.toString();
  return query ? `?${query}` : "";
}

/** Tamaños de página ofrecidos en el listado (el backend acepta hasta 200). */
export const TAMANOS_PAGINA = [10, 25, 50, 100] as const;

export function normalizarTamanoPagina(valor: unknown): number {
  const numero = Number(valor);
  return (TAMANOS_PAGINA as readonly number[]).includes(numero)
    ? numero
    : TAMANOS_PAGINA[0];
}

export function normalizarPagina(
  dto: PaginaTicketsDTO,
  pagina: number,
  tamano: number,
  hoy?: Date,
): PaginaTickets {
  return {
    tickets: dto.results.map((ticket) => mapearTicket(ticket, hoy)),
    total: dto.count,
    pagina,
    totalPaginas: Math.max(1, Math.ceil(dto.count / tamano)),
  };
}

/** Días hábiles dentro de los que un ticket abierto se considera "por vencer". */
export const DIAS_POR_VENCER = 3;

export interface ResumenTickets extends ResumenIndicadores {
  porMes: IndicadorMensual[];
  proximosVencer: TicketConFotos[];
  /** Tickets abiertos que vencen dentro de DIAS_POR_VENCER días hábiles. */
  porVencer: number;
}

/** Indicadores de gestión (§17) calculados por el backend. */
export interface ResumenIndicadores {
  total: number;
  porEstado: Record<TicketEstado, number>;
  /** Tickets no cerrados con fecha de vencimiento anterior a hoy. */
  vencidos: number;
  respondidos: number;
  tiempoRespuesta: PromedioDias;
  tiempoCierre: PromedioDias;
}

export interface PromedioDias {
  /** `null` cuando no hay tickets que promediar. */
  dias: number | null;
  muestra: number;
}

export interface ResumenDTO {
  total: number;
  por_estado: Partial<Record<TicketEstado, number>>;
  vencidos?: number;
  respondidos: number;
  tiempo_respuesta: { promedio_dias: number | null; muestra: number };
  tiempo_cierre: { promedio_dias: number | null; muestra: number };
}

export function mapearResumen(dto: ResumenDTO): ResumenIndicadores {
  return {
    total: dto.total,
    porEstado: completarEstados(dto.por_estado),
    vencidos: dto.vencidos ?? 0,
    respondidos: dto.respondidos,
    tiempoRespuesta: {
      dias: dto.tiempo_respuesta.promedio_dias,
      muestra: dto.tiempo_respuesta.muestra,
    },
    tiempoCierre: {
      dias: dto.tiempo_cierre.promedio_dias,
      muestra: dto.tiempo_cierre.muestra,
    },
  };
}

export function formatearPromedioDias(promedio: PromedioDias): string {
  if (promedio.dias == null) return "Sin datos";
  return `${promedio.dias.toFixed(1).replace(".", ",")} días`;
}

const MESES_RESUMEN = 9;
const MAX_MESES_RANGO = 12;
const MAX_PROXIMOS_VENCER = 4;

export interface MesResumen {
  clave: string;
  etiqueta: string;
  desde: string;
  hasta: string;
}

function dosDigitos(valor: number): string {
  return String(valor).padStart(2, "0");
}

function mesResumen(inicio: Date): MesResumen {
  const fin = new Date(inicio.getFullYear(), inicio.getMonth() + 1, 0);
  const anio = inicio.getFullYear();
  const mes = inicio.getMonth() + 1;
  return {
    clave: `${anio}-${dosDigitos(mes)}`,
    etiqueta: MESES[inicio.getMonth()],
    desde: `${anio}-${dosDigitos(mes)}-01`,
    hasta: `${fin.getFullYear()}-${dosDigitos(fin.getMonth() + 1)}-${dosDigitos(fin.getDate())}`,
  };
}

/**
 * Meses que muestra el gráfico del dashboard, del más antiguo al actual.
 * Cada rango usa fechas locales (YYYY-MM-DD) para consultar `fecha_desde` y
 * `fecha_hasta` contra la API.
 */
export function mesesDelResumen(
  hoy: Date = hoyEnSantiago(),
  cantidad: number = MESES_RESUMEN,
): MesResumen[] {
  const meses: MesResumen[] = [];
  for (let i = cantidad - 1; i >= 0; i -= 1) {
    meses.push(
      mesResumen(new Date(hoy.getFullYear(), hoy.getMonth() - i, 1)),
    );
  }
  return meses;
}

function mesDeFecha(valor?: string): Date | undefined {
  const fecha = fechaValida(valor);
  if (!fecha) return undefined;
  return new Date(Number(fecha.slice(0, 4)), Number(fecha.slice(5, 7)) - 1, 1);
}

/**
 * Meses del gráfico cuando el dashboard usa un rango personalizado. Si el
 * rango supera el máximo, muestra los meses más recientes.
 */
export function mesesDelRango(
  desde?: string,
  hasta?: string,
  hoy: Date = hoyEnSantiago(),
): MesResumen[] {
  const inicio = mesDeFecha(desde);
  const fin = mesDeFecha(hasta);
  if (!inicio && !fin) return mesesDelResumen(hoy);

  const mesFin = fin ?? new Date(hoy.getFullYear(), hoy.getMonth(), 1);
  const mesInicio =
    inicio ??
    new Date(
      mesFin.getFullYear(),
      mesFin.getMonth() - (MESES_RESUMEN - 1),
      1,
    );

  const meses: MesResumen[] = [];
  for (
    let cursor = new Date(mesInicio);
    cursor <= mesFin;
    cursor.setMonth(cursor.getMonth() + 1)
  ) {
    meses.push(mesResumen(cursor));
  }
  return meses.slice(-MAX_MESES_RANGO);
}

function completarEstados(
  parcial: Partial<Record<TicketEstado, number>>,
): Record<TicketEstado, number> {
  return Object.fromEntries(
    ESTADOS_TODOS.map((estado) => [estado, parcial[estado] ?? 0]),
  ) as Record<TicketEstado, number>;
}

/** Plazo vigente que se agota dentro de DIAS_POR_VENCER días hábiles. */
function esPorVencer(ticket: TicketConFotos): boolean {
  return (
    ticket.estado !== "VENCIDO" &&
    ticket.diasRestantes != null &&
    ticket.diasRestantes >= 0 &&
    ticket.diasRestantes <= DIAS_POR_VENCER
  );
}

/**
 * Agrega al resumen los datos que el backend no calcula: la serie mensual del
 * gráfico y los próximos vencimientos.
 */
export function construirResumen(
  indicadores: ResumenIndicadores,
  porMes: Record<string, number>,
  proximosVencer: TicketDTO[],
  hoy: Date = hoyEnSantiago(),
  meses: MesResumen[] = mesesDelResumen(hoy),
): ResumenTickets {
  const serie: IndicadorMensual[] = meses.map((mes) => ({
    mes: mes.etiqueta,
    valor: porMes[mes.clave] ?? 0,
  }));

  const abiertos = [...proximosVencer]
    .filter((dto) => !ESTADOS_CERRADOS.includes(dto.estado))
    .sort((a, b) => a.fecha_vencimiento.localeCompare(b.fecha_vencimiento))
    .map((dto) => mapearTicket(dto, hoy));

  return {
    ...indicadores,
    porVencer: abiertos.filter(esPorVencer).length,
    porMes: serie,
    proximosVencer: abiertos.slice(0, MAX_PROXIMOS_VENCER),
  };
}

export function formatearRelativo(
  valor: string,
  ahora: Date = new Date(),
): string {
  const minutos = Math.max(
    0,
    Math.round((ahora.getTime() - new Date(valor).getTime()) / 60000),
  );

  if (minutos < 1) return "ahora";
  if (minutos < 60) return `hace ${minutos} min`;

  const horas = Math.round(minutos / 60);
  if (horas < 24) return `hace ${horas} h`;

  return `${formatearFecha(valor)} · ${formatearHora(valor)}`;
}

const RESUMENES_TIPO: Record<TipoEvento, string> = {
  CREACION: "Nueva observación registrada",
  RESPUESTA: "La empresa registró su respuesta",
  COMENTARIO: "Nuevo comentario en la bitácora",
  SOLICITUD_SUBSANACION: "Se solicitó una nueva subsanación",
  CONFORMIDAD: "Se otorgó conformidad",
  CIERRE: "Ticket cerrado",
  REAPERTURA: "Ticket reabierto",
  EDICION: "Ticket editado",
  VENCIMIENTO: "Plazo vencido",
};

export function resumenActuacion(dto: {
  tipo: TipoEvento;
  texto: string;
}): string {
  const detalle = dto.texto.trim();
  if (detalle) {
    return detalle.length > 80 ? `${detalle.slice(0, 77)}…` : detalle;
  }
  return RESUMENES_TIPO[dto.tipo] ?? "Movimiento en la bitácora";
}

export type PeriodoReporte = "30" | "90" | "365" | "todo" | "personalizado";

export interface FiltrosDashboard {
  periodo?: PeriodoReporte;
  desde?: string;
  hasta?: string;
  empresa?: string;
  area?: string;
  estado?: string;
  supervisor?: string;
}

export const ETIQUETA_PERIODO: Record<PeriodoReporte, string> = {
  "30": "Últimos 30 días",
  "90": "Últimos 90 días",
  "365": "Este año",
  todo: "Todo el periodo",
  personalizado: "Rango personalizado",
};

const PERIODOS_VALIDOS = new Set<PeriodoReporte>([
  "30",
  "90",
  "365",
  "todo",
  "personalizado",
]);

export function normalizarPeriodo(valor?: string): PeriodoReporte {
  if (valor && PERIODOS_VALIDOS.has(valor as PeriodoReporte)) {
    return valor as PeriodoReporte;
  }
  return "30";
}

export function fechaDesdePeriodo(
  periodo: PeriodoReporte,
  hoy: Date = hoyEnSantiago(),
): string | undefined {
  if (periodo === "todo" || periodo === "personalizado") return undefined;
  const dias = Number(periodo);
  if (!Number.isFinite(dias) || dias <= 0) return undefined;

  const desde = new Date(
    hoy.getFullYear(),
    hoy.getMonth(),
    hoy.getDate() - dias,
  );
  return fechaISO(desde);
}

/** Fecha local en formato `YYYY-MM-DD`, el que aceptan los filtros del listado. */
export function fechaISO(fecha: Date): string {
  const anio = fecha.getFullYear();
  const mes = String(fecha.getMonth() + 1).padStart(2, "0");
  const dia = String(fecha.getDate()).padStart(2, "0");
  return `${anio}-${mes}-${dia}`;
}

/** "1 día" o "N días". */
export function formatearDias(dias: number): string {
  return `${dias} ${dias === 1 ? "día" : "días"}`;
}

/** "1 día hábil" o "N días hábiles". */
export function formatearDiasHabiles(dias: number): string {
  return `${formatearDias(dias)} ${dias === 1 ? "hábil" : "hábiles"}`;
}

/** Suma días hábiles (lunes a viernes) y devuelve `YYYY-MM-DD`. */
export function sumarDiasHabiles(fecha: Date, dias: number): string {
  const cursor = new Date(
    fecha.getFullYear(),
    fecha.getMonth(),
    fecha.getDate(),
  );
  let restantes = dias;
  while (restantes > 0) {
    cursor.setDate(cursor.getDate() + 1);
    const diaSemana = cursor.getDay();
    if (diaSemana !== 0 && diaSemana !== 6) restantes -= 1;
  }
  return fechaISO(cursor);
}

export function filtrosTicketsDesdeDashboard(
  filtros: FiltrosDashboard,
  hoy: Date = hoyEnSantiago(),
): FiltrosTickets {
  const periodo = normalizarPeriodo(filtros.periodo);
  const personalizado = periodo === "personalizado";
  return {
    fecha_desde: personalizado
      ? fechaValida(filtros.desde)
      : fechaDesdePeriodo(periodo, hoy),
    fecha_hasta: personalizado ? fechaValida(filtros.hasta) : undefined,
    todo: periodo === "todo" ? "1" : undefined,
    empresa: filtros.empresa || undefined,
    area: filtros.area || undefined,
    estado: filtros.estado || undefined,
    supervisor: filtros.supervisor || undefined,
  };
}

/** Etiqueta del rango personalizado; usa el nombre del período si no hay fechas. */
export function etiquetaRango(desde?: string, hasta?: string): string {
  const inicio = fechaValida(desde);
  const fin = fechaValida(hasta);
  if (inicio && fin) return `${formatearFecha(inicio)} a ${formatearFecha(fin)}`;
  if (inicio) return `Desde ${formatearFecha(inicio)}`;
  if (fin) return `Hasta ${formatearFecha(fin)}`;
  return ETIQUETA_PERIODO.personalizado;
}

/** Contenido del reporte PDF: sólo la tabla, o tabla más la ficha de cada ticket. */
export type AlcanceReporte = "resumen" | "detalle";

export function normalizarAlcance(valor?: string): AlcanceReporte {
  return valor === "detalle" ? "detalle" : "resumen";
}

export function construirQueryDashboard(filtros: FiltrosDashboard): string {
  const params = new URLSearchParams();
  const periodo = normalizarPeriodo(filtros.periodo);

  if (periodo === "personalizado") {
    params.set("periodo", periodo);
    const desde = fechaValida(filtros.desde);
    const hasta = fechaValida(filtros.hasta);
    if (desde) params.set("desde", desde);
    if (hasta) params.set("hasta", hasta);
  } else if (periodo !== "30") {
    params.set("periodo", periodo);
  }

  const campos = ["empresa", "area", "estado", "supervisor"] as const;
  for (const clave of campos) {
    const valor = filtros[clave]?.trim();
    if (valor) params.set(clave, valor);
  }

  const query = params.toString();
  return query ? `?${query}` : "";
}

/** Query del reporte PDF: filtros del dashboard y, sólo en detalle, el alcance. */
export function construirQueryReporte(
  filtros: FiltrosDashboard,
  alcance: AlcanceReporte = "resumen",
): string {
  const query = construirQueryDashboard(filtros);
  if (alcance === "resumen") return query;
  return `${query}${query ? "&" : "?"}alcance=${alcance}`;
}
