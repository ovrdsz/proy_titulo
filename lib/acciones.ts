"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  borrarSesion,
  COOKIE_ACCESS,
  COOKIE_REFRESH,
  crearSesion,
  type UsuarioSesion,
} from "./sesion";

export interface EstadoLogin {
  error?: string;
}

interface RespuestaLogin {
  access?: string;
  refresh?: string;
  usuario?: UsuarioSesion;
}

export async function login(
  _estado: EstadoLogin,
  formData: FormData,
): Promise<EstadoLogin> {
  const correo = String(formData.get("correo") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!correo || !password) {
    return { error: "Ingresa tu correo y tu contraseña." };
  }

  const backendUrl = process.env.BACKEND_URL ?? "http://127.0.0.1:8000";

  let respuesta: Response;
  try {
    respuesta = await fetch(`${backendUrl}/api/auth/login/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ correo, password }),
      cache: "no-store",
    });
  } catch {
    return {
      error: "No se pudo conectar con el servidor. Intenta nuevamente.",
    };
  }

  if (!respuesta.ok) {
    if (respuesta.status === 429) {
      return {
        error:
          "Demasiados intentos fallidos. Espera unos minutos e intenta nuevamente.",
      };
    }
    if (respuesta.status === 401) {
      return { error: "Correo o contraseña incorrectos." };
    }
    if (respuesta.status === 403) {
      return { error: "Tu cuenta está inactiva. Contacta al administrador." };
    }
    return { error: "Ocurrió un error inesperado. Intenta nuevamente." };
  }

  const datos = (await respuesta.json()) as RespuestaLogin;
  if (!datos.access || !datos.refresh || !datos.usuario) {
    return { error: "Respuesta inválida del servidor." };
  }

  await crearSesion(
    { access: datos.access, refresh: datos.refresh },
    datos.usuario,
  );
  redirect("/dashboard");
}

export interface EstadoActivacion {
  error?: string;
}

export async function activarCuenta(
  uid: string,
  token: string,
  _estado: EstadoActivacion,
  formData: FormData,
): Promise<EstadoActivacion> {
  const password = String(formData.get("password") ?? "");
  const confirmacion = String(formData.get("password_confirm") ?? "");

  if (password.length < 8) {
    return { error: "La contraseña debe tener al menos 8 caracteres." };
  }
  if (password !== confirmacion) {
    return { error: "Las contraseñas no coinciden." };
  }

  const backendUrl = process.env.BACKEND_URL ?? "http://127.0.0.1:8000";

  let respuesta: Response;
  try {
    respuesta = await fetch(
      `${backendUrl}/api/auth/invitacion/${encodeURIComponent(uid)}/${encodeURIComponent(token)}/`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          password,
          password_confirm: confirmacion,
        }),
        cache: "no-store",
      },
    );
  } catch {
    return {
      error: "No se pudo conectar con el servidor. Intenta nuevamente.",
    };
  }

  if (!respuesta.ok) {
    const cuerpo = (await respuesta.json().catch(() => null)) as {
      detail?: unknown;
    } | null;
    return {
      error:
        typeof cuerpo?.detail === "string"
          ? cuerpo.detail
          : "No se pudo crear la contraseña. Revisa el enlace e intenta nuevamente.",
    };
  }

  redirect("/login?activada=1");
}

export interface EstadoRecuperacion {
  mensaje?: string;
  error?: string;
}

export async function solicitarRecuperacion(
  _estado: EstadoRecuperacion,
  formData: FormData,
): Promise<EstadoRecuperacion> {
  const correo = String(formData.get("correo") ?? "").trim();

  if (!correo) {
    return { error: "Ingresa tu correo." };
  }

  const backendUrl = process.env.BACKEND_URL ?? "http://127.0.0.1:8000";

  let respuesta: Response;
  try {
    respuesta = await fetch(`${backendUrl}/api/auth/recuperar/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ correo }),
      cache: "no-store",
    });
  } catch {
    return {
      error: "No se pudo conectar con el servidor. Intenta nuevamente.",
    };
  }

  if (respuesta.status === 400) {
    return { error: "Ingresa un correo válido." };
  }
  if (!respuesta.ok) {
    return { error: "No se pudo enviar la solicitud. Intenta nuevamente." };
  }

  return {
    mensaje:
      "Si el correo está registrado, te enviamos un enlace para restablecer tu contraseña. Revisa también la carpeta de spam.",
  };
}

export async function restablecerPassword(
  uid: string,
  token: string,
  _estado: EstadoActivacion,
  formData: FormData,
): Promise<EstadoActivacion> {
  const password = String(formData.get("password") ?? "");
  const confirmacion = String(formData.get("password_confirm") ?? "");

  if (password.length < 8) {
    return { error: "La contraseña debe tener al menos 8 caracteres." };
  }
  if (password !== confirmacion) {
    return { error: "Las contraseñas no coinciden." };
  }

  const backendUrl = process.env.BACKEND_URL ?? "http://127.0.0.1:8000";

  let respuesta: Response;
  try {
    respuesta = await fetch(
      `${backendUrl}/api/auth/recuperar/${encodeURIComponent(uid)}/${encodeURIComponent(token)}/`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          password,
          password_confirm: confirmacion,
        }),
        cache: "no-store",
      },
    );
  } catch {
    return {
      error: "No se pudo conectar con el servidor. Intenta nuevamente.",
    };
  }

  if (!respuesta.ok) {
    const cuerpo = (await respuesta.json().catch(() => null)) as {
      detail?: unknown;
    } | null;
    return {
      error:
        typeof cuerpo?.detail === "string"
          ? cuerpo.detail
          : "No se pudo actualizar la contraseña. Revisa el enlace e intenta nuevamente.",
    };
  }

  redirect("/login?restablecida=1");
}

export async function logout(): Promise<void> {
  try {
    const store = await cookies();
    const access = store.get(COOKIE_ACCESS)?.value;
    const refresh = store.get(COOKIE_REFRESH)?.value;
    const backendUrl = process.env.BACKEND_URL ?? "http://127.0.0.1:8000";
    const cerrar = (token: string) =>
      fetch(`${backendUrl}/api/auth/logout/`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      });

    let respuesta: Response | null = access ? await cerrar(access) : null;
    if ((!respuesta || respuesta.status === 401) && refresh) {
      const renovacion = await fetch(`${backendUrl}/api/auth/refresh/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refresh }),
        cache: "no-store",
      });
      if (renovacion.ok) {
        const datos = (await renovacion.json()) as { access?: string };
        if (datos.access) respuesta = await cerrar(datos.access);
      }
    }
  } catch {
    // La cookie local se borra igual si el backend no está disponible.
  }
  await borrarSesion();
  redirect("/login");
}
