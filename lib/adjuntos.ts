export const MAX_ADJUNTOS = 5;
export const MAX_TAMANO_ADJUNTO = 10 * 1024 * 1024;
export const FORMATOS_ADJUNTOS = "PDF, Word, Excel, CSV o TXT";
export const ACCEPT_ADJUNTOS = ".pdf,.doc,.docx,.xls,.xlsx,.csv,.txt";

const EXTENSIONES = new Set(
  ACCEPT_ADJUNTOS.split(",").map((extension) => extension.slice(1)),
);

export interface AdjuntoSeleccionado {
  id: string;
  nombre: string;
  tamano: number;
  archivo: File;
  remoteId?: number;
}

/** Mismos límites y mensajes que el backend; la firma del archivo la valida él. */
export function validarAdjunto(archivo: File): string | null {
  const nombre = archivo.name;
  const extension = nombre.split(".").pop()?.toLowerCase() ?? "";

  if (!EXTENSIONES.has(extension)) {
    return `«${nombre}» no es un formato permitido. Adjunta ${FORMATOS_ADJUNTOS}.`;
  }
  if (archivo.size > MAX_TAMANO_ADJUNTO) {
    return `«${nombre}» supera los 10 MB.`;
  }
  return null;
}

export function procesarAdjuntos(
  archivos: File[],
  disponibles: number,
): { validos: File[]; errores: string[] } {
  const validos: File[] = [];
  const errores: string[] = [];
  let excedidos = 0;

  for (const archivo of archivos) {
    const motivo = validarAdjunto(archivo);
    if (motivo) {
      errores.push(motivo);
      continue;
    }
    if (validos.length >= disponibles) {
      excedidos += 1;
      continue;
    }
    validos.push(archivo);
  }

  if (excedidos > 0) {
    errores.push(
      `Puedes adjuntar hasta ${MAX_ADJUNTOS} antecedentes por envío.`,
    );
  }
  return { validos, errores };
}

export function agregarAdjuntos<T extends AdjuntoSeleccionado>(
  actuales: T[],
  nuevas: T[],
): T[] {
  return [...actuales, ...nuevas].slice(0, MAX_ADJUNTOS);
}

export function quitarAdjunto<T extends AdjuntoSeleccionado>(
  actuales: T[],
  id: string,
): T[] {
  return actuales.filter((adjunto) => adjunto.id !== id);
}

export function formatearTamano(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace(".", ",")} MB`;
}
