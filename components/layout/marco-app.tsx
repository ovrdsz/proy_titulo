"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import type { ResumenNotificaciones } from "@/lib/notificaciones";
import type { Rol, UsuarioSesion } from "@/lib/sesion";
import { BarraLateral, type ClaveNavegacion } from "./barra-lateral";
import { BarraSuperior } from "./barra-superior";

interface RutaVista {
  active: ClaveNavegacion;
  title: string;
  subtitle?: string;
}

const RUTAS: Record<string, RutaVista> = {
  "/dashboard": {
    active: "dashboard",
    title: "Reportes",
    subtitle: "Indicadores de fiscalización",
  },
  "/tickets": {
    active: "tickets",
    title: "Tickets",
    subtitle: "Gestión de observaciones de fiscalización",
  },
  "/tickets/nuevo": {
    active: "nuevo",
    title: "Nuevo ticket",
    subtitle: "Formulario de creación de observación",
  },
  "/tickets/borradores": {
    active: "borradores",
    title: "Borradores",
    subtitle: "Tickets guardados sin crear",
  },
  "/contratos": {
    active: "contratos",
    title: "Contratos",
    subtitle: "Contratos vigentes y órdenes de compra asociadas",
  },
  "/contratos/nuevo": {
    active: "contratos",
    title: "Nuevo contrato",
    subtitle: "Registro de contrato fiscalizado",
  },
  "/contratos/ordenes/nuevo": {
    active: "contratos",
    title: "Nueva orden de compra",
    subtitle: "Orden asociada al contrato correspondiente",
  },
  "/admin": {
    active: "admin",
    title: "Administración",
    subtitle: "Configuración y mantenedores del sistema",
  },
};

function resolverRuta(pathname: string): RutaVista {
  const exacta = RUTAS[pathname];
  if (exacta) return exacta;

  const detalleTicket = pathname.match(/^\/tickets\/([^/]+)$/);
  if (detalleTicket) {
    const sufijo = detalleTicket[1];
    // El id de la ruta suele ser el código completo (FIS-2026-0004); solo se
    // arma cuando llega el número suelto.
    const codigo = /^FIS-\d{4}-\d+$/i.test(sufijo)
      ? sufijo.toUpperCase()
      : /^\d+$/.test(sufijo)
        ? `FIS-2026-${sufijo.padStart(4, "0")}`
        : sufijo;
    return {
      active: "tickets",
      title: `Ticket ${codigo}`,
      subtitle: "Detalle y bitácora de la observación",
    };
  }

  const detalleContrato = pathname.match(/^\/contratos\/([^/]+)$/);
  if (detalleContrato && detalleContrato[1] !== "nuevo") {
    return {
      active: "contratos",
      title: `Contrato ${detalleContrato[1]}`,
      subtitle: "Antecedentes y gestión del contrato",
    };
  }

  if (pathname.startsWith("/contratos/")) {
    return {
      active: "contratos",
      title: "Contratos",
      subtitle: "Contratos vigentes y órdenes de compra asociadas",
    };
  }
  return { active: "dashboard", title: "Reportes" };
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
  const { active, title, subtitle } = resolverRuta(pathname);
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
          title={title}
          subtitle={subtitle}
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
      </div>
    </div>
  );
}
