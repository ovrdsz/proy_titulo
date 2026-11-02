import { NextRequest, NextResponse } from "next/server";
import {
  COOKIE_ACCESS,
  COOKIE_REFRESH,
  COOKIE_USUARIO,
  VIDAS_TOKEN,
  opcionesCookie,
} from "@/lib/sesion";

const RUTAS_PROTEGIDAS = ["/dashboard", "/tickets", "/contratos", "/admin"];

export default async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const esProtegida = RUTAS_PROTEGIDAS.some(
    (ruta) => pathname === ruta || pathname.startsWith(`${ruta}/`),
  );
  const esLogin = pathname === "/login" || pathname === "/";

  if (!esProtegida && !esLogin) return NextResponse.next();

  const access = request.cookies.get(COOKIE_ACCESS)?.value;
  const refresh = request.cookies.get(COOKIE_REFRESH)?.value;
  const usuario = request.cookies.get(COOKIE_USUARIO)?.value;

  if (esLogin) {
    if (usuario) {
      return NextResponse.redirect(new URL("/dashboard", request.url));
    }
    return NextResponse.next();
  }

  if (!usuario) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  if (access) return NextResponse.next();

  if (!refresh) {
    const sinSesion = NextResponse.redirect(new URL("/login", request.url));
    sinSesion.cookies.delete(COOKIE_USUARIO);
    return sinSesion;
  }

  const backendUrl = process.env.BACKEND_URL ?? "http://127.0.0.1:8000";
  try {
    const respuesta = await fetch(`${backendUrl}/api/auth/refresh/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh }),
      cache: "no-store",
    });
    if (!respuesta.ok) throw new Error("refresh rechazado");

    const datos = (await respuesta.json()) as {
      access?: string;
      refresh?: string;
    };
    if (!datos.access || !datos.refresh) throw new Error("respuesta inválida");

    const renovada = NextResponse.next();
    renovada.cookies.set(
      COOKIE_ACCESS,
      datos.access,
      opcionesCookie(VIDAS_TOKEN.access),
    );
    renovada.cookies.set(
      COOKIE_REFRESH,
      datos.refresh,
      opcionesCookie(VIDAS_TOKEN.refresh),
    );
    return renovada;
  } catch {
    const sinSesion = NextResponse.redirect(new URL("/login", request.url));
    sinSesion.cookies.delete(COOKIE_ACCESS);
    sinSesion.cookies.delete(COOKIE_REFRESH);
    sinSesion.cookies.delete(COOKIE_USUARIO);
    return sinSesion;
  }
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|svg|jpg|jpeg|ico|webp|css|js)$).*)",
  ],
};
