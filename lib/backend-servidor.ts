import "server-only";

import { cookies } from "next/headers";

import {
  actualizarTokens,
  COOKIE_ACCESS,
  COOKIE_REFRESH,
} from "@/lib/sesion";

const BACKEND_URL = process.env.BACKEND_URL ?? "http://127.0.0.1:8000";

function respuestaJson(cuerpo: unknown, status: number): Response {
  return Response.json(cuerpo, { status });
}

// fetch descomprime el cuerpo pero conserva content-length del origen: al
// reenviarlo el navegador corta la respuesta en ese tamaño.
function respuestaDelBackend(respuesta: Response): Response {
  if (!respuesta.body) return respuesta;

  const headers = new Headers(respuesta.headers);
  headers.delete("content-length");
  headers.delete("content-encoding");
  headers.delete("transfer-encoding");
  return new Response(respuesta.body, {
    status: respuesta.status,
    statusText: respuesta.statusText,
    headers,
  });
}

export async function llamarBackend(
  ruta: string,
  init: RequestInit = {},
): Promise<Response> {
  const store = await cookies();
  const access = store.get(COOKIE_ACCESS)?.value;
  const refresh = store.get(COOKIE_REFRESH)?.value;

  if (!access && !refresh) {
    return respuestaJson({ error: "sesion-expirada" }, 401);
  }

  let respuesta: Response;
  try {
    respuesta = await fetch(`${BACKEND_URL}${ruta}`, {
      ...init,
      headers: {
        ...(init.headers ?? {}),
        ...(access ? { Authorization: `Bearer ${access}` } : {}),
      },
      cache: "no-store",
    });
  } catch {
    return respuestaJson({ error: "backend-no-disponible" }, 502);
  }

  if (respuesta.status !== 401) return respuestaDelBackend(respuesta);

  if (!refresh) {
    return respuestaJson({ error: "sesion-expirada" }, 401);
  }

  let respuestaRefresh: Response;
  try {
    respuestaRefresh = await fetch(`${BACKEND_URL}/api/auth/refresh/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh }),
      cache: "no-store",
    });
  } catch {
    return respuestaJson({ error: "backend-no-disponible" }, 502);
  }

  if (!respuestaRefresh.ok) {
    const cuerpo = (await respuestaRefresh.json().catch(() => null)) as {
      detail?: string;
    } | null;
    return respuestaJson(
      {
        error:
          cuerpo?.detail === "sesion-reemplazada"
            ? "sesion-reemplazada"
            : "sesion-expirada",
      },
      401,
    );
  }

  const datos = (await respuestaRefresh.json()) as {
    access?: string;
    refresh?: string;
  };

  if (!datos.access) {
    return respuestaJson({ error: "sesion-expirada" }, 401);
  }

  await actualizarTokens({
    access: datos.access,
    refresh: datos.refresh ?? refresh,
  });

  try {
    return respuestaDelBackend(
      await fetch(`${BACKEND_URL}${ruta}`, {
        ...init,
        headers: {
          ...(init.headers ?? {}),
          Authorization: `Bearer ${datos.access}`,
        },
        cache: "no-store",
      }),
    );
  } catch {
    return respuestaJson({ error: "backend-no-disponible" }, 502);
  }
}
