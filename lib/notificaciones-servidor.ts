import "server-only";

import { llamarBackend } from "./backend-servidor";
import {
  resumirNotificaciones,
  type PaginaNotificacionesDTO,
  type ResumenNotificaciones,
} from "./notificaciones";

const TAMANO_PANEL = 20;

export async function listarNotificaciones(
  tamano: number = TAMANO_PANEL,
  pagina: number = 1,
): Promise<ResumenNotificaciones> {
  const respuesta = await llamarBackend(
    `/api/notificaciones/?page_size=${tamano}&page=${pagina}`,
  );

  if (!respuesta.ok) {
    return { noLeidas: 0, total: 0, notificaciones: [] };
  }

  const datos = (await respuesta.json()) as PaginaNotificacionesDTO;
  return resumirNotificaciones(datos);
}
