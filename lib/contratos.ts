import type { Contrato, OrdenCompra, SupervisorEmpresa } from "./datos/tipos";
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

export interface CambioMontoDTO {
  monto_anterior: number | string | null;
  monto_nuevo: number | string;
  motivo: string;
  usuario: string;
  creado_en: string;
}

export interface ContratoDTO {
  codigo: string;
  id_licitacion?: string;
  nombre: string;
  empresa_rut: string;
  empresa_nombre: string;
  supervisores_empresa?: SupervisorEmpresa[];
  fecha_inicio: string;
  fecha_termino: string;
  monto_actual?: number | string | null;
  dias_respuesta_ticket: number;
  vigente: boolean;
  estado_vigencia?: "VIGENTE" | "PENDIENTE" | "TERMINADO";
  ordenes_compra?: OrdenCompraDTO[];
  historial_montos?: CambioMontoDTO[];
}

const SOLO_FECHA = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Las fechas de contratos y órdenes llegan siempre como YYYY-MM-DD. */
export function formatearFecha(valor: string): string {
  const partes = SOLO_FECHA.exec(valor);
  if (!partes) return valor;
  return `${partes[3]}-${partes[2]}-${partes[1]}`;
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
    idLicitacion: dto.id_licitacion ?? "",
    nombre: dto.nombre,
    rutEmpresa: dto.empresa_rut,
    empresa: dto.empresa_nombre,
    supervisoresEmpresa: dto.supervisores_empresa ?? [],
    fechaInicio: formatearFecha(dto.fecha_inicio),
    fechaTermino: formatearFecha(dto.fecha_termino),
    fechaTerminoISO: dto.fecha_termino,
    pendiente: dto.estado_vigencia === "PENDIENTE",
    diaRespuestaTicket: dto.dias_respuesta_ticket,
    vigente: dto.vigente,
    montoActual:
      dto.monto_actual === null || dto.monto_actual === undefined
        ? null
        : Number(dto.monto_actual),
    ordenesCompra: (dto.ordenes_compra ?? []).map(mapearOrdenCompra),
    historialMontos: (dto.historial_montos ?? []).map((cambio) => ({
      montoAnterior:
        cambio.monto_anterior === null ? null : Number(cambio.monto_anterior),
      montoNuevo: Number(cambio.monto_nuevo),
      motivo: cambio.motivo,
      usuario: cambio.usuario,
      fecha: formatearFecha(cambio.creado_en.slice(0, 10)),
    })),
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
  idLicitacion: string;
  nombre: string;
  empresaRut: string;
  fechaInicio: string;
  fechaTermino: string;
  montoActual: string;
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
  id_licitacion: "idLicitacion",
  nombre: "nombre",
  empresa_rut: "empresaRut",
  empresa: "empresaRut",
  fecha_inicio: "fechaInicio",
  fecha_termino: "fechaTermino",
  monto_actual: "montoActual",
  motivo_monto: "motivo",
  dias_respuesta_ticket: "diaRespuestaTicket",
};

const CAMPOS_ORDEN: Record<string, string> = {
  codigo: "codigo",
  monto: "monto",
  fecha: "fecha",
};

export function validarContrato(
  datos: DatosContrato,
  codigoAutomatico = false,
): ErroresFormulario {
  const errores: ErroresFormulario = {};

  if (!codigoAutomatico && !datos.codigo.trim()) {
    errores.codigo = "Indica el código del contrato.";
  }
  if (!datos.nombre.trim()) errores.nombre = "Indica el nombre del contrato.";
  if (!datos.empresaRut) errores.empresaRut = "Selecciona la empresa.";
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

  if (datos.montoActual.trim() !== "") {
    const monto = Number(datos.montoActual);
    if (!Number.isFinite(monto) || monto < 0) {
      errores.montoActual = "Indica un monto válido en pesos.";
    }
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
    id_licitacion: datos.idLicitacion.trim(),
    nombre: datos.nombre.trim(),
    empresa_rut: datos.empresaRut,
    fecha_inicio: datos.fechaInicio,
    fecha_termino: datos.fechaTermino,
    monto_actual:
      datos.montoActual.trim() === "" ? null : Number(datos.montoActual),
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

export const SECCIONES_CONTRATO = [
  "resumen",
  "ordenes",
  "supervisores",
  "tickets",
] as const;

export type SeccionContrato = (typeof SECCIONES_CONTRATO)[number];

export function normalizarSeccionContrato(
  valor: string | string[] | undefined,
): SeccionContrato {
  return typeof valor === "string" &&
    SECCIONES_CONTRATO.includes(valor as SeccionContrato)
    ? (valor as SeccionContrato)
    : "resumen";
}

