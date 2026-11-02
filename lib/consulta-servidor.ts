import "server-only";

import { mapearTicket, type TicketConFotos, type TicketDTO } from "./tickets";

const BACKEND_URL = process.env.BACKEND_URL ?? "http://127.0.0.1:8000";

export async function obtenerConsultaExterna(
  token: string,
): Promise<TicketConFotos | null> {
  // Next entrega el parámetro de ruta todavía codificado y el token firmado
  // trae ":" literales; se decodifica una vez para no enviarlo doble.
  let limpio = token;
  try {
    limpio = decodeURIComponent(token);
  } catch {
    // Si no venía codificado, se usa tal cual.
  }

  let respuesta: Response;
  try {
    respuesta = await fetch(
      `${BACKEND_URL}/api/consulta/${encodeURIComponent(limpio)}/`,
      { cache: "no-store" },
    );
  } catch {
    return null;
  }

  if (!respuesta.ok) return null;

  return mapearTicket((await respuesta.json()) as TicketDTO);
}
