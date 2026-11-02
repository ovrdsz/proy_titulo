import {
  MAX_FOTOS,
  MAX_TAMANO_FOTO,
  MAX_TAMANO_FOTO_ORIGINAL,
} from "./nuevo-ticket";
import { redimensionarFoto } from "./redimensionar-foto";

export interface FotoAdjunta {
  id: string;
  nombre: string;
  archivo: File;
  url: string;
}

export interface ResultadoProcesarFotos {
  fotos: File[];
  descartadasPorTamano: number;
  descartadasPorLimite: number;
  noProcesadas: number;
}

// Reduce cada archivo en el navegador (máx. 1600 px) antes de adjuntarlo, y
// aplica el límite de peso sobre el resultado y no sobre el original.
export async function procesarFotos(
  archivos: File[],
  disponibles: number,
): Promise<ResultadoProcesarFotos> {
  const dentroDeTamano = archivos.filter(
    (archivo) => archivo.size <= MAX_TAMANO_FOTO_ORIGINAL,
  );
  const descartadasPorTamano = archivos.length - dentroDeTamano.length;

  const candidatas = dentroDeTamano.slice(0, Math.max(0, disponibles));
  const descartadasPorLimite = dentroDeTamano.length - candidatas.length;

  let porTamano = descartadasPorTamano;
  let noProcesadas = 0;
  const fotos: File[] = [];

  // Secuencial a propósito: decodificar varias fotos grandes a la vez puede
  // agotar la memoria en celulares de gama baja.
  for (const candidata of candidatas) {
    try {
      const reducida = await redimensionarFoto(candidata);
      if (reducida.size > MAX_TAMANO_FOTO) {
        porTamano += 1;
        continue;
      }
      fotos.push(reducida);
    } catch {
      noProcesadas += 1;
    }
  }

  return {
    fotos,
    descartadasPorTamano: porTamano,
    descartadasPorLimite,
    noProcesadas,
  };
}

export function mensajeAvisoFotos(
  resultado: ResultadoProcesarFotos,
): string | null {
  const partes: string[] = [];

  if (resultado.descartadasPorTamano > 0) {
    partes.push(`${resultado.descartadasPorTamano} por superar los 25 MB`);
  }
  if (resultado.noProcesadas > 0) {
    partes.push(`${resultado.noProcesadas} por no poder procesarse`);
  }
  if (resultado.descartadasPorLimite > 0) {
    partes.push(
      `${resultado.descartadasPorLimite} por exceder el máximo de ${MAX_FOTOS} fotografías`,
    );
  }

  if (partes.length === 0) return null;

  const total =
    resultado.descartadasPorTamano +
    resultado.noProcesadas +
    resultado.descartadasPorLimite;
  return total === 1
    ? `Se omitió 1 archivo: ${partes[0]}.`
    : `Se omitieron ${total} archivos: ${partes.join(" y ")}.`;
}

export function crearFotoAdjunta(archivo: File, id: string): FotoAdjunta {
  return {
    id,
    nombre: archivo.name,
    archivo,
    url: URL.createObjectURL(archivo),
  };
}

export function liberarFoto(foto: FotoAdjunta) {
  URL.revokeObjectURL(foto.url);
}
