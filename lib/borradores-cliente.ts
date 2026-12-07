import type {
  AdjuntoBorradorDTO,
  BorradorDTO,
  ConflictoBorrador,
  FotoBorradorDTO,
} from "./borradores";
import type { BorradorLocal } from "./borradores-local";

export class ErrorBorrador extends Error {
  constructor(
    mensaje: string,
    public borrador?: BorradorLocal,
  ) {
    super(mensaje);
    this.name = "ErrorBorrador";
  }
}

export class BorradorEliminado extends Error {
  constructor() {
    super(
      "Este borrador ya no existe en el servidor: se eliminó o se reemplazó por el límite de 5.",
    );
    this.name = "BorradorEliminado";
  }
}

async function cuerpoJson(respuesta: Response): Promise<unknown> {
  return respuesta.json().catch(() => null);
}

async function leerDto(respuesta: Response): Promise<BorradorDTO> {
  if (!respuesta.ok) {
    throw new ErrorBorrador(`No se pudo guardar el borrador (${respuesta.status}).`);
  }
  return (await respuesta.json()) as BorradorDTO;
}

export async function listarBorradoresRemotos(): Promise<BorradorDTO[]> {
  const respuesta = await fetch("/api/borradores", { cache: "no-store" });
  if (!respuesta.ok) {
    throw new ErrorBorrador(`No se pudieron cargar los borradores (${respuesta.status}).`);
  }
  return (await respuesta.json()) as BorradorDTO[];
}

export async function obtenerBorradorRemoto(
  id: string,
): Promise<BorradorDTO | null> {
  const respuesta = await fetch(`/api/borradores/${encodeURIComponent(id)}`, {
    cache: "no-store",
  });
  if (respuesta.status === 404) return null;
  if (!respuesta.ok) {
    throw new ErrorBorrador(`No se pudo abrir el borrador (${respuesta.status}).`);
  }
  return (await respuesta.json()) as BorradorDTO;
}

export async function crearBorradorRemoto(
  datos: BorradorLocal["datos"],
): Promise<BorradorDTO> {
  const respuesta = await fetch("/api/borradores", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ datos }),
  });
  return leerDto(respuesta);
}

async function actualizarBorradorRemoto(
  id: string,
  datos: BorradorLocal["datos"],
  version: number,
  forzar: boolean,
): Promise<BorradorDTO | ConflictoBorrador> {
  const respuesta = await fetch(`/api/borradores/${encodeURIComponent(id)}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ datos, version, forzar }),
  });
  if (respuesta.status === 409) {
    return (await cuerpoJson(respuesta)) as ConflictoBorrador;
  }
  if (respuesta.status === 404) throw new BorradorEliminado();
  return leerDto(respuesta);
}

export async function eliminarBorradorRemoto(id: string): Promise<void> {
  const respuesta = await fetch(`/api/borradores/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
  if (!respuesta.ok && respuesta.status !== 404) {
    throw new ErrorBorrador(`No se pudo eliminar el borrador (${respuesta.status}).`);
  }
}

async function subirArchivo<T>(
  id: string,
  tipo: "fotos" | "adjuntos",
  archivo: File,
): Promise<T> {
  const cuerpo = new FormData();
  cuerpo.append("archivo", archivo, archivo.name);
  const respuesta = await fetch(
    `/api/borradores/${encodeURIComponent(id)}/${tipo}`,
    { method: "POST", body: cuerpo },
  );
  if (!respuesta.ok) {
    throw new ErrorBorrador(`No se pudo subir ${archivo.name} (${respuesta.status}).`);
  }
  return (await respuesta.json()) as T;
}

async function eliminarArchivoRemoto(
  id: string,
  tipo: "fotos" | "adjuntos",
  archivoId: number,
): Promise<void> {
  const respuesta = await fetch(
    `/api/borradores/${encodeURIComponent(id)}/${tipo}/${archivoId}`,
    { method: "DELETE" },
  );
  if (!respuesta.ok && respuesta.status !== 404) {
    throw new ErrorBorrador(`No se pudo quitar el archivo (${respuesta.status}).`);
  }
}

export interface ResultadoSincronizacion {
  borrador: BorradorLocal;
  conflicto?: ConflictoBorrador;
}

export async function sincronizarBorrador(
  local: BorradorLocal,
  opciones: { forzar?: boolean } = {},
): Promise<ResultadoSincronizacion> {
  // Copia mutable: si una subida falla, el error conserva lo ya sincronizado
  // (id remoto, versión e ids de archivos) para que el reintento no duplique.
  let parcial: BorradorLocal = {
    ...local,
    fotos: local.fotos.map((foto) => ({ ...foto })),
    adjuntos: local.adjuntos.map((adjunto) => ({ ...adjunto })),
    fotosQuitar: [...local.fotosQuitar],
    adjuntosQuitar: [...local.adjuntosQuitar],
  };

  try {
    if (!parcial.remoteId) {
      const creado = await crearBorradorRemoto(parcial.datos);
      parcial = { ...parcial, remoteId: creado.id, version: creado.version };
    } else {
      const actualizado = await actualizarBorradorRemoto(
        parcial.remoteId,
        parcial.datos,
        parcial.version,
        opciones.forzar ?? false,
      );
      if ("borrador" in actualizado) {
        return { borrador: local, conflicto: actualizado };
      }
      parcial = { ...parcial, version: actualizado.version };
    }

    const remoteId = parcial.remoteId;
    if (!remoteId) {
      throw new ErrorBorrador("No se pudo identificar el borrador.");
    }

    for (const fotoId of parcial.fotosQuitar) {
      await eliminarArchivoRemoto(remoteId, "fotos", fotoId);
      parcial = {
        ...parcial,
        fotosQuitar: parcial.fotosQuitar.filter((id) => id !== fotoId),
      };
    }
    for (const adjuntoId of parcial.adjuntosQuitar) {
      await eliminarArchivoRemoto(remoteId, "adjuntos", adjuntoId);
      parcial = {
        ...parcial,
        adjuntosQuitar: parcial.adjuntosQuitar.filter(
          (id) => id !== adjuntoId,
        ),
      };
    }

    for (const foto of parcial.fotos) {
      if (foto.remoteId) continue;
      const subida = await subirArchivo<FotoBorradorDTO>(
        remoteId,
        "fotos",
        foto.archivo,
      );
      foto.remoteId = subida.id;
    }

    for (const adjunto of parcial.adjuntos) {
      if (adjunto.remoteId) continue;
      const subido = await subirArchivo<AdjuntoBorradorDTO>(
        remoteId,
        "adjuntos",
        adjunto.archivo,
      );
      adjunto.remoteId = subido.id;
    }

    return {
      borrador: {
        ...parcial,
        fotosQuitar: [],
        adjuntosQuitar: [],
        pendiente: false,
        actualizadoEn: new Date().toISOString(),
      },
    };
  } catch (error) {
    if (error instanceof BorradorEliminado) throw error;
    throw new ErrorBorrador(
      error instanceof Error ? error.message : "No se pudo sincronizar el borrador.",
      parcial,
    );
  }
}

async function descargarArchivo(url: string, nombre: string): Promise<File> {
  if (!url) throw new ErrorBorrador(`El archivo «${nombre}» no está disponible.`);
  const respuesta = await fetch(url);
  if (!respuesta.ok) {
    throw new ErrorBorrador(`No se pudo recuperar «${nombre}».`);
  }
  const blob = await respuesta.blob();
  return new File([blob], nombre, {
    type: blob.type || "application/octet-stream",
  });
}

export async function materializarBorrador(
  dto: BorradorDTO,
): Promise<BorradorLocal> {
  const [fotos, adjuntos] = await Promise.all([
    Promise.all(
      (dto.fotos ?? []).map(async (foto) => ({
        id: `foto-remota-${foto.id}`,
        nombre: foto.nombre_original,
        tamano: foto.tamano,
        archivo: await descargarArchivo(foto.archivo, foto.nombre_original),
        remoteId: foto.id,
      })),
    ),
    Promise.all(
      (dto.adjuntos ?? []).map(async (adjunto) => ({
        id: `adjunto-remoto-${adjunto.id}`,
        nombre: adjunto.nombre_original,
        tamano: adjunto.tamano,
        archivo: await descargarArchivo(adjunto.archivo, adjunto.nombre_original),
        remoteId: adjunto.id,
      })),
    ),
  ]);

  return {
    id: dto.id,
    remoteId: dto.id,
    version: dto.version,
    datos: dto.datos,
    fotos,
    adjuntos,
    fotosQuitar: [],
    adjuntosQuitar: [],
    actualizadoEn: dto.fecha_actualizacion,
    pendiente: false,
    eliminado: false,
  };
}
