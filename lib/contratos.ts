import type { Contrato, OrdenCompra } from "./datos/tipos";
import { mensajeGeneralDesdeCuerpo } from "./errores-envio";

export interface EmpresaDTO {
  rut: string;
  nombre: string;
}

/**
 * Etiqueta de una empresa para selectores de filtro.
 *
 * Los nombres de empresa no son únicos (solo el RUT lo es), así que cuando
 * comparten nombre se agrega el RUT para que cada opción sea distinguible.
 */
export function etiquetaEmpresa(
  empresa: EmpresaDTO,
  empresas: EmpresaDTO[],
): string {
  const repetido =
    empresas.filter((otra) => otra.nombre === empresa.nombre).length > 1;
  return repetido ? `${empresa.nombre} (${empresa.rut})` : empresa.nombre;
}

/** Traduce el valor de un filtro de empresa (RUT o nombre) a texto legible. */
export function etiquetaEmpresaFiltro(
  valor: string,
  empresas: EmpresaDTO[],
): string {
  if (!valor) return "Todas";
  const empresa = empresas.find((e) => e.rut === valor);
  return empresa ? etiquetaEmpresa(empresa, empresas) : valor;
}

export interface OrdenCompraDTO {
  codigo: string;
  monto: number;
  fecha: string;
}

export interface ContratoDTO {
  codigo: string;
  nombre: string;
  empresa_rut: string;
  empresa_nombre: string;
  supervisor_id?: number | null;
  supervisor_nombre?: string | null;
  supervisor_rut?: string | null;
  fecha_inicio: string;
  fecha_termino: string;
  dias_respuesta_ticket: number;
  vigente: boolean;
  estado_vigencia?: "VIGENTE" | "PENDIENTE" | "TERMINADO";
  ordenes_compra?: OrdenCompraDTO[];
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

/** Las fechas de contratos y órdenes llegan siempre como YYYY-MM-DD. */
function formatearFecha(valor: string): string {
  const partes = SOLO_FECHA.exec(valor);
  if (!partes) return valor;
  return `${Number(partes[3])} ${MESES[Number(partes[2]) - 1]} ${partes[1]}`;
}

const MONTO_CLP = new Intl.NumberFormat("es-CL", {
  style: "currency",
  currency: "CLP",
  maximumFractionDigits: 0,
});

export function formatearMonto(monto: number): string {
  return MONTO_CLP.format(monto);
}

export function mapearOrdenCompra(dto: OrdenCompraDTO): OrdenCompra {
  return {
    codigo: dto.codigo,
    monto: dto.monto,
    fecha: formatearFecha(dto.fecha),
  };
}

export function mapearContrato(dto: ContratoDTO): Contrato {
  return {
    codigo: dto.codigo,
    nombre: dto.nombre,
    rutEmpresa: dto.empresa_rut,
    empresa: dto.empresa_nombre,
    supervisorId: dto.supervisor_id,
    supervisorNombre: dto.supervisor_nombre,
    supervisorRut: dto.supervisor_rut,
    fechaInicio: formatearFecha(dto.fecha_inicio),
    fechaTermino: formatearFecha(dto.fecha_termino),
    fechaTerminoISO: dto.fecha_termino,
    pendiente: dto.estado_vigencia === "PENDIENTE",
    diaRespuestaTicket: dto.dias_respuesta_ticket,
    vigente: dto.vigente,
    ordenesCompra: (dto.ordenes_compra ?? []).map(mapearOrdenCompra),
  };
}

export function contratosDeRut(
  contratos: Contrato[],
  rutEmpresa: string,
): Contrato[] {
  if (!rutEmpresa) return [];
  return contratos.filter((contrato) => contrato.rutEmpresa === rutEmpresa);
}

export interface DatosContrato {
  codigo: string;
  nombre: string;
  empresaRut: string;
  supervisorId?: string;
  fechaInicio: string;
  fechaTermino: string;
  diaRespuestaTicket: string;
}

export interface DatosOrdenCompra {
  codigo: string;
  monto: string;
  fecha: string;
}

export type ErroresFormulario = Record<string, string>;

const CAMPOS_CONTRATO: Record<string, string> = {
  codigo: "codigo",
  nombre: "nombre",
  empresa_rut: "empresaRut",
  empresa: "empresaRut",
  supervisor: "supervisorId",
  supervisor_id: "supervisorId",
  fecha_inicio: "fechaInicio",
  fecha_termino: "fechaTermino",
  dias_respuesta_ticket: "diaRespuestaTicket",
};

const CAMPOS_ORDEN: Record<string, string> = {
  codigo: "codigo",
  monto: "monto",
  fecha: "fecha",
};

export function validarContrato(datos: DatosContrato): ErroresFormulario {
  const errores: ErroresFormulario = {};

  if (!datos.codigo.trim()) errores.codigo = "Indica el código del contrato.";
  if (!datos.nombre.trim()) errores.nombre = "Indica el nombre del contrato.";
  if (!datos.empresaRut) errores.empresaRut = "Selecciona la empresa.";
  if (!datos.supervisorId) errores.supervisorId = "Asigna un supervisor al contrato.";
  if (!datos.fechaInicio) errores.fechaInicio = "Indica la fecha de inicio.";
  if (!datos.fechaTermino) errores.fechaTermino = "Indica la fecha de término.";
  if (
    datos.fechaInicio &&
    datos.fechaTermino &&
    datos.fechaTermino < datos.fechaInicio
  ) {
    errores.fechaTermino =
      "La fecha de término no puede ser anterior a la de inicio.";
  }

  const dias = Number(datos.diaRespuestaTicket);
  if (!Number.isInteger(dias) || dias < 1 || dias > 365) {
    errores.diaRespuestaTicket = "Indica entre 1 y 365 días hábiles.";
  }

  return errores;
}

export function validarOrdenCompra(
  datos: DatosOrdenCompra,
): ErroresFormulario {
  const errores: ErroresFormulario = {};

  if (!datos.codigo.trim()) errores.codigo = "Indica el código de la orden.";
  if (!datos.fecha) errores.fecha = "Indica la fecha de la orden.";

  const monto = Number(datos.monto);
  if (!Number.isInteger(monto) || monto <= 0) {
    errores.monto = "Indica un monto en pesos, mayor que cero.";
  }

  return errores;
}

export function construirCuerpoContrato(datos: DatosContrato) {
  return {
    codigo: datos.codigo.trim(),
    nombre: datos.nombre.trim(),
    empresa_rut: datos.empresaRut,
    supervisor_id: datos.supervisorId ? Number(datos.supervisorId) : null,
    fecha_inicio: datos.fechaInicio,
    fecha_termino: datos.fechaTermino,
    dias_respuesta_ticket: Number(datos.diaRespuestaTicket),
  };
}

export function construirCuerpoOrdenCompra(datos: DatosOrdenCompra) {
  return {
    codigo: datos.codigo.trim(),
    monto: Number(datos.monto),
    fecha: datos.fecha,
  };
}

export function mapearErroresBackend(
  cuerpo: unknown,
  claves: Record<string, string>,
): ErroresFormulario {
  if (typeof cuerpo !== "object" || cuerpo === null) return {};

  const errores: ErroresFormulario = {};

  for (const [clave, valor] of Object.entries(cuerpo)) {
    const campo = claves[clave];
    if (!campo) continue;

    const mensaje = Array.isArray(valor) ? valor[0] : valor;
    if (typeof mensaje === "string" && mensaje.trim()) {
      errores[campo] = mensaje;
    }
  }

  const general = mensajeGeneralDesdeCuerpo(cuerpo);
  if (general) errores.general = general;

  return errores;
}

export const CLAVES_CONTRATO = CAMPOS_CONTRATO;
export const CLAVES_ORDEN = CAMPOS_ORDEN;
