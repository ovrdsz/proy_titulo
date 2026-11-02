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

const NOMBRE_BASE = "muni-borradores";
const ALMACEN = "borradores";
const VERSION_BASE = 1;
let baseAbierta: Promise<IDBDatabase | null> | null = null;

function abrirBase(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === "undefined") return Promise.resolve(null);
  if (baseAbierta) return baseAbierta;

  baseAbierta = new Promise((resolve) => {
    try {
      const solicitud = indexedDB.open(NOMBRE_BASE, VERSION_BASE);
      solicitud.onupgradeneeded = () => {
        const base = solicitud.result;
        if (!base.objectStoreNames.contains(ALMACEN)) {
          base.createObjectStore(ALMACEN, { keyPath: "id" });
        }
      };
      solicitud.onsuccess = () => resolve(solicitud.result);
      solicitud.onerror = () => resolve(null);
      solicitud.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });

  return baseAbierta;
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

export async function soportaBorradoresLocales(): Promise<boolean> {
  return (await abrirBase()) !== null;
}

export async function guardarBorradorLocal(
  borrador: BorradorLocal,
): Promise<void> {
  const base = await abrirBase();
  if (!base) return;
  await transaccion(base, "readwrite", (almacen) =>
    almacen.put(borrador),
  );
}

export async function leerBorradorLocal(
  id: string,
): Promise<BorradorLocal | null> {
  const base = await abrirBase();
  if (!base) return null;
  return (
    (await transaccion(base, "readonly", (almacen) => almacen.get(id))) ??
    null
  );
}

export async function listarBorradoresLocales(): Promise<BorradorLocal[]> {
  const base = await abrirBase();
  if (!base) return [];
  return transaccion(base, "readonly", (almacen) => almacen.getAll());
}

export async function eliminarBorradorLocal(id: string): Promise<void> {
  const base = await abrirBase();
  if (!base) return;
  await transaccion(base, "readwrite", (almacen) => almacen.delete(id));
}
