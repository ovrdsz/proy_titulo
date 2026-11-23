import {
  MAX_DIRECCION,
  MAX_REFERENCIA,
  MAX_SECTOR,
  MAX_TEXTO_LARGO,
} from "./limites";
import { parsearCoordenadas } from "./ubicacion";

export interface DatosEditarTicket {
  empresaRut: string;
  contrato: string;
  area: string;
  responsableId?: string;
  prioridad: string;
  fechaObservacion: string;
  descripcion: string;
  direccion: string;
  sector: string;
  referencia: string;
  coordenadas: string;
}

export type ErroresEditarTicket = Partial<
  Record<keyof DatosEditarTicket | "general", string>
>;

interface OpcionesValidacion {
  areaOriginal?: string;
  requiereResponsable?: boolean;
}

export function validarEdicionTicket(
  datos: DatosEditarTicket,
  opciones: OpcionesValidacion = {},
): ErroresEditarTicket {
  const errores: ErroresEditarTicket = {};

  if (!datos.empresaRut.trim()) errores.empresaRut = "Selecciona la empresa.";
  if (!datos.contrato.trim()) errores.contrato = "Selecciona el contrato.";
  if (!datos.area.trim()) errores.area = "Selecciona el área responsable.";
  if (
    opciones.requiereResponsable &&
    datos.area.trim() !== (opciones.areaOriginal ?? "").trim() &&
    !datos.responsableId
  ) {
    errores.responsableId =
      "Selecciona un inspector responsable para el área de destino.";
  }
  if (!datos.prioridad.trim()) errores.prioridad = "Selecciona la prioridad.";
  if (!datos.fechaObservacion.trim()) {
    errores.fechaObservacion = "Indica la fecha de la observación.";
  }
  if (!datos.descripcion.trim()) {
    errores.descripcion = "Describe la observación detectada.";
  } else if (datos.descripcion.length > MAX_TEXTO_LARGO) {
    errores.descripcion = `La descripción no puede superar los ${MAX_TEXTO_LARGO} caracteres.`;
  }
  if (!datos.direccion.trim()) {
    errores.direccion = "Indica la dirección del lugar observado.";
  } else if (datos.direccion.length > MAX_DIRECCION) {
    errores.direccion = `La dirección no puede superar los ${MAX_DIRECCION} caracteres.`;
  }
  if (datos.sector.length > MAX_SECTOR) {
    errores.sector = `El sector no puede superar los ${MAX_SECTOR} caracteres.`;
  }
  if (datos.referencia.length > MAX_REFERENCIA) {
    errores.referencia = `La referencia no puede superar los ${MAX_REFERENCIA} caracteres.`;
  }
  if (datos.coordenadas.trim() && !parsearCoordenadas(datos.coordenadas)) {
    errores.coordenadas = "Usa coordenadas con formato latitud, longitud.";
  }

  return errores;
}

export function construirCuerpoEdicion(datos: DatosEditarTicket) {
  const punto = parsearCoordenadas(datos.coordenadas.trim());
  return {
    empresa_rut: datos.empresaRut.trim(),
    contrato: datos.contrato.trim(),
    area: datos.area.trim(),
    ...(datos.responsableId !== undefined
      ? {
          responsable_id: datos.responsableId
            ? Number(datos.responsableId)
            : null,
        }
      : {}),
    prioridad: datos.prioridad.trim(),
    fecha_observacion: datos.fechaObservacion,
    descripcion: datos.descripcion.trim(),
    direccion: datos.direccion.trim(),
    sector: datos.sector.trim(),
    referencia: datos.referencia.trim(),
    latitud: punto?.latitud ?? null,
    longitud: punto?.longitud ?? null,
  };
}
