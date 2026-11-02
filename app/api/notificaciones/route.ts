import { llamarBackend } from "@/lib/backend-servidor";
import {
  resumirNotificaciones,
  type PaginaNotificacionesDTO,
} from "@/lib/notificaciones";

const TAMANO_PANEL = 20;

export async function GET(peticion: Request) {
  const url = new URL(peticion.url);
  const pagina = Math.max(1, Number(url.searchParams.get("page")) || 1);

  const respuesta = await llamarBackend(
    `/api/notificaciones/?page_size=${TAMANO_PANEL}&page=${pagina}`,
  );

  if (!respuesta.ok) {
    return Response.json(
      { noLeidas: 0, total: 0, notificaciones: [] },
      { status: respuesta.status },
    );
  }

  const datos = (await respuesta.json()) as PaginaNotificacionesDTO;
  return Response.json(resumirNotificaciones(datos));
}
