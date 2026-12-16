import type { AdjuntoSeleccionado } from "./adjuntos";
import type { DatosNuevoTicket } from "./nuevo-ticket";

export interface FotoBorradorLocal {
  id: string;
  nombre: string;
  tamano: number;
  archivo: File;
  remoteId?: number;
}

export type AdjuntoBorradorLocal = AdjuntoSeleccionado;

export interface BorradorLocal {
  id: string;
  remoteId: string | null;
  version: number;
  datos: DatosNuevoTicket;
  fotos: FotoBorradorLocal[];
  adjuntos: AdjuntoBorradorLocal[];
  fotosQuitar: number[];
  adjuntosQuitar: number[];
  actualizadoEn: string;
  pendiente: boolean;
  eliminado: boolean;
}

const PREFIJO_BASE = "muni-borradores";
const ALMACEN = "borradores";
const VERSION_BASE = 1;
const basesAbiertas = new Map<number, Promise<IDBDatabase | null>>();

function nombreBase(usuarioId: number): string {
  return `${PREFIJO_BASE}-${usuarioId}`;
}

function abrirBase(usuarioId: number): Promise<IDBDatabase | null> {
  if (typeof indexedDB === "undefined") return Promise.resolve(null);
  if (!Number.isInteger(usuarioId) || usuarioId <= 0) {
    return Promise.resolve(null);
  }
  const existente = basesAbiertas.get(usuarioId);
  if (existente) return existente;

  const solicitud = new Promise<IDBDatabase | null>((resolve) => {
    try {
      const apertura = indexedDB.open(nombreBase(usuarioId), VERSION_BASE);
      apertura.onupgradeneeded = () => {
        const base = apertura.result;
        if (!base.objectStoreNames.contains(ALMACEN)) {
          base.createObjectStore(ALMACEN, { keyPath: "id" });
        }
      };
      apertura.onsuccess = () => resolve(apertura.result);
      apertura.onerror = () => resolve(null);
      apertura.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
  basesAbiertas.set(usuarioId, solicitud);
  return solicitud;
}

function transaccion<T>(
  base: IDBDatabase,
  modo: IDBTransactionMode,
  accion: (almacen: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  return new Promise((resolve, reject) => {
    const tx = base.transaction(ALMACEN, modo);
    const peticion = accion(tx.objectStore(ALMACEN));
    peticion.onsuccess = () => resolve(peticion.result);
    peticion.onerror = () => reject(peticion.error);
    tx.onerror = () => reject(tx.error);
  });
}

export async function soportaBorradoresLocales(
  usuarioId: number,
): Promise<boolean> {
  return (await abrirBase(usuarioId)) !== null;
}

export async function guardarBorradorLocal(
  borrador: BorradorLocal,
  usuarioId: number,
): Promise<void> {
  const base = await abrirBase(usuarioId);
  if (!base) return;
  await transaccion(base, "readwrite", (almacen) =>
    almacen.put(borrador),
  );
}

export async function leerBorradorLocal(
  id: string,
  usuarioId: number,
): Promise<BorradorLocal | null> {
  const base = await abrirBase(usuarioId);
  if (!base) return null;
  return (
    (await transaccion(base, "readonly", (almacen) => almacen.get(id))) ??
    null
  );
}

export async function listarBorradoresLocales(
  usuarioId: number,
): Promise<BorradorLocal[]> {
  const base = await abrirBase(usuarioId);
  if (!base) return [];
  return transaccion(base, "readonly", (almacen) => almacen.getAll());
}

export async function eliminarBorradorLocal(
  id: string,
  usuarioId: number,
): Promise<void> {
  const base = await abrirBase(usuarioId);
  if (!base) return;
  await transaccion(base, "readwrite", (almacen) => almacen.delete(id));
}

export async function limpiarBorradoresLocales(
  usuarioId: number,
): Promise<void> {
  const base = await abrirBase(usuarioId);
  if (!base) return;
  await new Promise<void>((resolve, reject) => {
    const tx = base.transaction(ALMACEN, "readwrite");
    tx.objectStore(ALMACEN).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}
