"use server";

import { redirect } from "next/navigation";
import { borrarSesion, crearSesion, type UsuarioSesion } from "./sesion";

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

export async function logout(): Promise<void> {
  await borrarSesion();
  redirect("/login");
}
