import "server-only";

import { llamarBackend } from "./backend-servidor";
import {
  formatearRelativo,
  resumenActuacion,
  type ActividadReciente,
  type PaginaActuacionesDTO,
} from "./tickets";

export async function listarActuacionesRecientes(
  tamano = 5,
): Promise<ActividadReciente[]> {
  const respuesta = await llamarBackend(
    `/api/actuaciones/?page_size=${tamano}`,
  );

  if (!respuesta.ok) {
    return [];
  }

  const pagina = (await respuesta.json()) as PaginaActuacionesDTO;

  return pagina.results.map((actuacion) => ({
    id: actuacion.id,
    codigo: actuacion.ticket.codigo,
    estado: actuacion.ticket.estado,
    texto: resumenActuacion(actuacion),
    cuando: formatearRelativo(actuacion.fecha_creacion),
  }));
}
