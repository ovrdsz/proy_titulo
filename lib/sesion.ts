import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import type { CargoMunicipal } from "./datos/tipos";

export type RolBackend = "MUNICIPAL" | "EMPRESA";
export type Rol = "municipal" | "empresa";
export type Cargo = CargoMunicipal;

export interface EmpresaResumen {
  rut: string;
  nombre: string;
}

export interface UsuarioSesion {
  id: number;
  nombre: string;
  correo: string;
  rol: RolBackend;
  cargo?: Cargo;
  puede_modificar_contratos?: boolean;
  empresa: EmpresaResumen | null;
  area_id?: number | null;
  area?: { id: number; nombre: string; activa: boolean } | null;
  areas?: { id: number; nombre: string; activa: boolean }[];
}

export interface TokensSesion {
  access: string;
  refresh: string;
}

export const COOKIE_ACCESS = "muni_access";
export const COOKIE_REFRESH = "muni_refresh";
export const COOKIE_USUARIO = "muni_usuario";

export const VIDAS_TOKEN = {
  access: 60 * 60,
  refresh: 7 * 24 * 60 * 60,
} as const;

const esProduccion = process.env.NODE_ENV === "production";

export function opcionesCookie(maxAge: number) {
  return {
    httpOnly: true,
    secure: esProduccion,
    sameSite: "lax" as const,
    path: "/",
    maxAge,
  };
}

export async function crearSesion(
  tokens: TokensSesion,
  usuario: UsuarioSesion,
): Promise<void> {
  const store = await cookies();
  store.set(COOKIE_ACCESS, tokens.access, opcionesCookie(VIDAS_TOKEN.access));
  store.set(COOKIE_REFRESH, tokens.refresh, opcionesCookie(VIDAS_TOKEN.refresh));
  store.set(
    COOKIE_USUARIO,
    JSON.stringify(usuario),
    opcionesCookie(VIDAS_TOKEN.refresh),
  );
}

export async function actualizarTokens(tokens: TokensSesion): Promise<void> {
  const store = await cookies();
  store.set(COOKIE_ACCESS, tokens.access, opcionesCookie(VIDAS_TOKEN.access));
  store.set(COOKIE_REFRESH, tokens.refresh, opcionesCookie(VIDAS_TOKEN.refresh));
}

export async function borrarSesion(): Promise<void> {
  const store = await cookies();
  store.delete(COOKIE_ACCESS);
  store.delete(COOKIE_REFRESH);
  store.delete(COOKIE_USUARIO);
}

export async function leerSesion(): Promise<UsuarioSesion | null> {
  const store = await cookies();
  const raw = store.get(COOKIE_USUARIO)?.value;
  if (!raw) return null;
  try {
    return JSON.parse(raw) as UsuarioSesion;
  } catch {
    return null;
  }
}

export async function verificarSesion(): Promise<UsuarioSesion> {
  const usuario = await leerSesion();
  if (!usuario) redirect("/login");
  return usuario;
}

export function rolInterfaz(rol: RolBackend): Rol {
  return rol === "EMPRESA" ? "empresa" : "municipal";
}

export { esAutorizado, puedeCerrarTicket } from "./permisos";

export async function getRol(): Promise<Rol> {
  const usuario = await verificarSesion();
  return rolInterfaz(usuario.rol);
}
