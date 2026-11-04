import { mensajeGeneralDesdeCuerpo } from "./errores-envio";
import { parsearCoordenadas } from "./ubicacion";

export const MAX_FOTOS = 5;
export const MAX_TAMANO_FOTO = 10 * 1024 * 1024;
// Las fotografías se reducen en el navegador antes de enviarse, por eso el
// original puede pesar más que el límite final que exige el backend.
export const MAX_TAMANO_FOTO_ORIGINAL = 25 * 1024 * 1024;

export interface ArchivoFoto {
  id: string;
  nombre: string;
  tamano: number;
  remoteId?: number;
}

export interface FotoConArchivo extends ArchivoFoto {
  url: string;
  archivo: File;
}

export interface DatosNuevoTicket {
  empresaRut: string;
  contrato: string;
  area: string;
  supervisorRut: string;
  prioridad: string;
  fechaHora: string;
  descripcion: string;
  direccion: string;
  sector: string;
  referencia: string;
  coordenadas: string;
}

export type CampoNuevoTicket = keyof DatosNuevoTicket | "fotos" | "adjuntos";
export type ErroresNuevoTicket = Partial<
  Record<CampoNuevoTicket | "general", string>
>;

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

const CLAVES_BACKEND: Record<string, CampoNuevoTicket> = {
  empresa_rut: "empresaRut",
  supervisor_rut: "supervisorRut",
  contrato: "contrato",
  area: "area",
  prioridad: "prioridad",
  fecha_observacion: "fechaHora",
  descripcion: "descripcion",
  fotos: "fotos",
  adjuntos: "adjuntos",
  direccion: "direccion",
  sector: "sector",
  referencia: "referencia",
  latitud: "coordenadas",
  longitud: "coordenadas",
};

function formatearFecha(fecha: Date): string {
  const dia = String(fecha.getDate()).padStart(2, "0");
  return `${dia} ${MESES[fecha.getMonth()]} ${fecha.getFullYear()}`;
}

export function formatearFechaHora(valor: string): string {
  if (!valor) return "—";

  const fecha = new Date(valor);
  if (Number.isNaN(fecha.getTime())) return "—";

  const completar = (numero: number) => String(numero).padStart(2, "0");
  return `${formatearFecha(fecha)}, ${completar(fecha.getHours())}:${completar(fecha.getMinutes())}`;
}

export function calcularVencimiento(
  fechaHora: string,
  plazoDias: number,
  feriados: string[] = [],
): string {
  if (!fechaHora) return "—";

  const fecha = new Date(fechaHora);
  if (Number.isNaN(fecha.getTime())) return "—";

  const inhabil = new Set(feriados);
  const clave = (valor: Date) =>
    `${valor.getFullYear()}-${String(valor.getMonth() + 1).padStart(2, "0")}-${String(
      valor.getDate(),
    ).padStart(2, "0")}`;

  let restantes = Math.max(0, Math.trunc(plazoDias));
  while (restantes > 0) {
    fecha.setDate(fecha.getDate() + 1);
    const dia = fecha.getDay();
    if (dia !== 0 && dia !== 6 && !inhabil.has(clave(fecha))) restantes -= 1;
  }

  return formatearFecha(fecha);
}

export function validarNuevoTicket(
  datos: DatosNuevoTicket,
  fotos: ArchivoFoto[],
): ErroresNuevoTicket {
  const errores: ErroresNuevoTicket = {};

  if (!datos.empresaRut.trim()) {
    errores.empresaRut = "Selecciona la empresa o entidad.";
  }
  if (!datos.contrato.trim()) {
    errores.contrato = "Selecciona el contrato asociado.";
  }
  if (!datos.area.trim()) {
    errores.area = "Selecciona el área responsable.";
  }
  if (!datos.supervisorRut.trim()) {
    errores.supervisorRut = "Selecciona al supervisor asignado.";
  }
  if (!datos.fechaHora.trim()) {
    errores.fechaHora = "Indica la fecha y hora de la observación.";
  }
  if (!datos.descripcion.trim()) {
    errores.descripcion = "Describe la observación detectada.";
  }
  if (fotos.length === 0) {
    errores.fotos = "Agrega al menos una fotografía de la evidencia.";
  }

  return errores;
}

export function agregarFotos<T extends ArchivoFoto>(
  actuales: T[],
  nuevas: T[],
): T[] {
  return [...actuales, ...nuevas].slice(0, MAX_FOTOS);
}

export function quitarFoto<T extends ArchivoFoto>(actuales: T[], id: string): T[] {
  return actuales.filter((foto) => foto.id !== id);
}

export function construirCuerpoTicket(
  datos: DatosNuevoTicket,
  fotos: FotoConArchivo[],
  adjuntos: Array<{ nombre: string; archivo: File }> = [],
): FormData {
  const cuerpo = new FormData();
  cuerpo.set("empresa_rut", datos.empresaRut);
  cuerpo.set("supervisor_rut", datos.supervisorRut);
  cuerpo.set("contrato", datos.contrato);
  cuerpo.set("area", datos.area);
  cuerpo.set("prioridad", datos.prioridad);
  cuerpo.set("fecha_observacion", datos.fechaHora);
  cuerpo.set("descripcion", datos.descripcion);
  cuerpo.set("direccion", datos.direccion.trim());
  cuerpo.set("sector", datos.sector.trim());
  cuerpo.set("referencia", datos.referencia.trim());
  const punto = parsearCoordenadas(datos.coordenadas.trim());
  if (punto) {
    cuerpo.set("latitud", String(punto.latitud));
    cuerpo.set("longitud", String(punto.longitud));
  }

  for (const foto of fotos) {
    cuerpo.append("fotos", foto.archivo, foto.nombre);
  }
  for (const adjunto of adjuntos) {
    cuerpo.append("adjuntos", adjunto.archivo, adjunto.nombre);
  }

  return cuerpo;
}

export function mapearErroresBackend(cuerpo: unknown): ErroresNuevoTicket {
  if (typeof cuerpo !== "object" || cuerpo === null) return {};

  const errores: ErroresNuevoTicket = {};

  for (const [clave, valor] of Object.entries(cuerpo)) {
    const campo = CLAVES_BACKEND[clave];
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
