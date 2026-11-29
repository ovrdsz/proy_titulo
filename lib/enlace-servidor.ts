import "server-only";

const BACKEND_URL = process.env.BACKEND_URL ?? "http://127.0.0.1:8000";

export interface EnlaceUsuario {
  nombre: string;
  correo: string;
}

async function validarEnlace(ruta: string): Promise<EnlaceUsuario | null> {
  let respuesta: Response;
  try {
    respuesta = await fetch(`${BACKEND_URL}${ruta}`, { cache: "no-store" });
  } catch {
    return null;
  }

  if (!respuesta.ok) return null;
  return (await respuesta.json()) as EnlaceUsuario;
}

export function validarInvitacion(
  uid: string,
  token: string,
): Promise<EnlaceUsuario | null> {
  return validarEnlace(
    `/api/auth/invitacion/${encodeURIComponent(uid)}/${encodeURIComponent(token)}/`,
  );
}

export function validarRecuperacion(
  uid: string,
  token: string,
): Promise<EnlaceUsuario | null> {
  return validarEnlace(
    `/api/auth/recuperar/${encodeURIComponent(uid)}/${encodeURIComponent(token)}/`,
  );
}
