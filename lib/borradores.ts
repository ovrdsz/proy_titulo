import type { DatosNuevoTicket } from "./nuevo-ticket";

export interface FotoBorradorDTO {
  id: number;
  nombre_original: string;
  tamano: number;
  orden: number;
  archivo: string;
}

export interface AdjuntoBorradorDTO {
  id: number;
  nombre_original: string;
  tamano: number;
  tipo: string;
  orden: number;
  archivo: string;
}

export interface BorradorDTO {
  id: string;
  datos: DatosNuevoTicket;
  version: number;
  fecha_actualizacion: string;
  fotos: FotoBorradorDTO[];
  adjuntos: AdjuntoBorradorDTO[];
}

export interface ConflictoBorrador {
  detail: string;
  borrador: BorradorDTO;
}

export function datosVacios(prioridad = ""): DatosNuevoTicket {
  return {
    empresaRut: "",
    contrato: "",
    area: "",
    supervisorRut: "",
    responsableId: "",
    prioridad,
    fechaHora: "",
    descripcion: "",
    direccion: "",
    sector: "",
    referencia: "",
    coordenadas: "",
  };
}

// Prioridad y fecha se completan solas: no convierten el formulario vacío
// en un borrador ni en un cambio del usuario.
const CAMPOS_CONTENIDO = [
  "empresaRut",
  "contrato",
  "area",
  "supervisorRut",
  "responsableId",
  "descripcion",
  "direccion",
  "sector",
  "referencia",
  "coordenadas",
] as const;

export function hayContenidoBorrador(
  datos: DatosNuevoTicket,
  fotos: number,
  adjuntos: number,
): boolean {
  if (fotos > 0 || adjuntos > 0) return true;
  return CAMPOS_CONTENIDO.some((campo) => (datos[campo] ?? "").trim() !== "");
}

export function hayCambiosEnDatos(
  datos: DatosNuevoTicket,
  iniciales: DatosNuevoTicket,
): boolean {
  return CAMPOS_CONTENIDO.some((campo) => datos[campo] !== iniciales[campo]);
}

function limpiarTexto(valor: string): string {
  return valor.replace(/\s+/g, " ").trim();
}

export function tituloBorrador(datos: DatosNuevoTicket): string {
  const candidato = [datos.descripcion, datos.sector, datos.area]
    .map(limpiarTexto)
    .find(Boolean);
  if (!candidato) return "Borrador sin descripción";
  return candidato.length > 90 ? `${candidato.slice(0, 89)}…` : candidato;
}

export function detalleBorrador(datos: DatosNuevoTicket): string {
  const titulo = tituloBorrador(datos);
  return (
    [datos.empresaRut, datos.contrato, datos.area]
      .map(limpiarTexto)
      .filter((parte) => parte && parte !== titulo)
      .join(" · ") || "Sin empresa ni área"
  );
}

export function fechaBorrador(valor: string): string {
  const fecha = new Date(valor);
  if (Number.isNaN(fecha.getTime())) return "—";
  return new Intl.DateTimeFormat("es-CL", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(fecha);
}
