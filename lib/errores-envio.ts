export interface ArchivoEnviado {
  id: string;
  nombre: string;
}

export interface ErroresArchivos {
  general?: string;
  porId: Record<string, string>;
}

export type ClaveArchivos = "fotos" | "adjuntos";

export interface ContextoEnvio {
  registro: string;
  permiso: string;
}

type Registro = Record<string, unknown>;

// Códigos que emite el proxy de Next ante fallos técnicos. No son mensajes
// para la persona y no deben mostrarse en el banner.
const CODIGOS_INTERNOS = new Set([
  "multipart-invalido",
  "sesion-expirada",
  "backend-no-disponible",
  "ticket-no-encontrado",
]);

function esRegistro(valor: unknown): valor is Registro {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor);
}

function textosUtiles(valor: unknown): string[] {
  const lista = Array.isArray(valor) ? valor : [valor];
  return lista.filter(
    (item): item is string => typeof item === "string" && item.trim() !== "",
  );
}

export function mensajeGeneralDesdeCuerpo(cuerpo: unknown): string | null {
  if (!esRegistro(cuerpo)) return null;

  for (const clave of ["detail", "non_field_errors"]) {
    const [mensaje] = textosUtiles(cuerpo[clave]);
    if (mensaje) return mensaje;
  }

  const [error] = textosUtiles(cuerpo.error);
  if (error && !CODIGOS_INTERNOS.has(error)) return error;

  return null;
}

export function erroresArchivosPorIndice(
  cuerpo: unknown,
  enviados: ArchivoEnviado[],
  clave: ClaveArchivos = "fotos",
): ErroresArchivos {
  const resultado: ErroresArchivos = { porId: {} };
  if (!esRegistro(cuerpo)) return resultado;

  const valor = cuerpo[clave];
  if (Array.isArray(valor)) {
    const mensajes = textosUtiles(valor);
    if (mensajes.length > 0) resultado.general = mensajes.join(" ");
    return resultado;
  }
  if (!esRegistro(valor)) return resultado;

  const generales: string[] = [];
  for (const [indice, item] of Object.entries(valor)) {
    const mensajes = textosUtiles(item);
    if (mensajes.length === 0) continue;

    const archivo = /^\d+$/.test(indice) ? enviados[Number(indice)] : undefined;
    if (archivo) {
      resultado.porId[archivo.id] =
        `«${archivo.nombre}»: ${mensajes.join(" · ")}`;
    } else {
      generales.push(...mensajes);
    }
  }

  if (generales.length > 0) resultado.general = generales.join(" ");
  return resultado;
}

export function tieneErroresArchivos(errores: ErroresArchivos): boolean {
  return Object.keys(errores.porId).length > 0 || errores.general !== undefined;
}

/** Errores de fotos y antecedentes de una misma respuesta 400 del backend. */
export function erroresDeArchivos(
  cuerpo: unknown,
  fotos: ArchivoEnviado[],
  adjuntos: ArchivoEnviado[],
): { fotos: ErroresArchivos; adjuntos: ErroresArchivos; hay: boolean } {
  const deFotos = erroresArchivosPorIndice(cuerpo, fotos, "fotos");
  const deAdjuntos = erroresArchivosPorIndice(cuerpo, adjuntos, "adjuntos");

  return {
    fotos: deFotos,
    adjuntos: deAdjuntos,
    hay: tieneErroresArchivos(deFotos) || tieneErroresArchivos(deAdjuntos),
  };
}

export function mensajeParaEstado(
  status: number,
  cuerpo: unknown,
  contexto: ContextoEnvio,
): string {
  if (status === 401) return "Tu sesión expiró. Inicia sesión nuevamente.";
  if (status === 403) {
    return `Tu perfil no permite ${contexto.permiso}.`;
  }
  if (status === 413) {
    return "Los archivos superan el tamaño que acepta el servidor. Quita alguno e intenta nuevamente.";
  }
  if (status === 502) {
    return "No se pudo conectar con el servidor. Revisa tu conexión.";
  }

  const base = `El servidor no pudo guardar ${contexto.registro}. Tus datos siguen en el formulario; intenta nuevamente en unos minutos.`;
  const referencia =
    esRegistro(cuerpo) && typeof cuerpo.referencia === "string"
      ? cuerpo.referencia
      : null;
  return referencia ? `${base} Referencia: ${referencia}.` : base;
}
