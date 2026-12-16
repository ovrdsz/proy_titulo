"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import type { ResumenNotificaciones } from "@/lib/notificaciones";
import type { Rol, UsuarioSesion } from "@/lib/sesion";
import { BarraLateral, type ClaveNavegacion } from "./barra-lateral";
import { BarraSuperior } from "./barra-superior";
import { EnlacePrivacidad } from "./enlace-privacidad";
import { VigilanteSesion } from "./vigilante-sesion";

function resolverActiva(pathname: string): ClaveNavegacion {
  if (pathname === "/tickets/nuevo") return "nuevo";
  if (pathname.startsWith("/tickets/borradores")) return "borradores";
  if (pathname.startsWith("/tickets/mapa")) return "mapa";
  if (pathname.startsWith("/tickets")) return "tickets";
  if (pathname.startsWith("/contratos")) return "contratos";
  if (pathname.startsWith("/admin/auditoria")) return "auditoria";
  if (pathname.startsWith("/admin")) return "admin";
  return "dashboard";
}

export function MarcoApp({
  rol = "municipal",
  usuario,
  notificacionesIniciales,
  children,
}: {
  rol?: Rol;
  usuario: UsuarioSesion;
  notificacionesIniciales: ResumenNotificaciones;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const active = resolverActiva(pathname);
  const [menuAbierto, setMenuAbierto] = useState(false);
  const refDisparadorMenu = useRef<HTMLElement | null>(null);
  const menuEstuvoAbierto = useRef(false);

  // El foco se captura al abrir, antes de que el fondo quede `inert`; se
  // devuelve al botón del menú recién cuando el atributo ya se retiró.
  useEffect(() => {
    if (menuAbierto) {
      menuEstuvoAbierto.current = true;
      return;
    }
    if (!menuEstuvoAbierto.current) return;
    menuEstuvoAbierto.current = false;
    refDisparadorMenu.current?.focus();
  }, [menuAbierto]);

  useEffect(() => {
    if (!menuAbierto) return;

    const alPresionarTecla = (evento: KeyboardEvent) => {
      if (evento.key === "Escape") setMenuAbierto(false);
    };
    const anchoEscritorio = window.matchMedia("(min-width: 1024px)");
    const alCambiarAncho = () => {
      if (anchoEscritorio.matches) setMenuAbierto(false);
    };

    document.addEventListener("keydown", alPresionarTecla);
    anchoEscritorio.addEventListener("change", alCambiarAncho);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", alPresionarTecla);
      anchoEscritorio.removeEventListener("change", alCambiarAncho);
      document.body.style.overflow = "";
    };
  }, [menuAbierto]);

  return (
    <div className="flex min-h-dvh">
      <BarraLateral
        active={active}
        rol={rol}
        usuario={usuario}
        abierto={menuAbierto}
        onCerrar={() => setMenuAbierto(false)}
      />
      <div
        className="flex min-w-0 flex-1 flex-col"
        // Con el drawer abierto, el resto de la página sale del orden de foco.
        inert={menuAbierto}
      >
        <BarraSuperior
          usuario={usuario}
          notificacionesIniciales={notificacionesIniciales}
          onAbrirMenu={() => {
            refDisparadorMenu.current = document.activeElement as HTMLElement | null;
            setMenuAbierto(true);
          }}
        />
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-4 sm:px-6 sm:py-6 lg:px-8">
          {children}
        </main>
        <footer className="px-4 py-4 text-center">
          <EnlacePrivacidad />
        </footer>
      </div>
      <VigilanteSesion />
    </div>
  );
}
