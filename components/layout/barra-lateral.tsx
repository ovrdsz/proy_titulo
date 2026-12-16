"use client";

import { useEffect, useRef, type ReactNode } from "react";
import Link from "next/link";
import type { Rol, UsuarioSesion } from "@/lib/sesion";
import { logout } from "@/lib/acciones";
import { limpiarBorradoresLocales } from "@/lib/borradores-local";
import { Logo } from "../logo";
import { iniciales } from "./iniciales";
import {
  IconoArchivoTexto,
  IconoCerrar,
  IconoCuadricula,
  IconoSalir,
  IconoMas,
  IconoAjustes,
  IconoPortapapeles,
  IconoTicket,
  IconoUbicacion,
} from "../iconos";

export type ClaveNavegacion =
  | "dashboard"
  | "tickets"
  | "mapa"
  | "nuevo"
  | "borradores"
  | "contratos"
  | "admin"
  | "auditoria";

interface ItemNavegacion {
  key: ClaveNavegacion;
  href: string;
  label: string;
  icon: (props: { className?: string }) => ReactNode;
}

const grupos: { titulo: string; items: ItemNavegacion[] }[] = [
  {
    titulo: "General",
    items: [
      { key: "dashboard", href: "/dashboard", label: "Reportes", icon: IconoCuadricula },
      { key: "tickets", href: "/tickets", label: "Tickets", icon: IconoTicket },
      {
        key: "mapa",
        href: "/tickets/mapa",
        label: "Mapa de tickets",
        icon: IconoUbicacion,
      },
      { key: "contratos", href: "/contratos", label: "Contratos", icon: IconoArchivoTexto },
    ],
  },
  {
    titulo: "Operación",
    items: [
      { key: "nuevo", href: "/tickets/nuevo", label: "Nuevo ticket", icon: IconoMas },
      {
        key: "borradores",
        href: "/tickets/borradores",
        label: "Borradores",
        icon: IconoPortapapeles,
      },
    ],
  },
  {
    titulo: "Sistema",
    items: [
      { key: "admin", href: "/admin", label: "Administración", icon: IconoAjustes },
      {
        key: "auditoria",
        href: "/admin/auditoria",
        label: "Auditoría",
        icon: IconoPortapapeles,
      },
    ],
  },
];

const CLAVES_SUPERVISOR: ClaveNavegacion[] = ["dashboard", "tickets", "mapa"];

function EnlaceItemNavegacion({
  item,
  active,
  onNavegar,
}: {
  item: ItemNavegacion;
  active: ClaveNavegacion;
  onNavegar?: () => void;
}) {
  const isActive = item.key === active;
  const Icon = item.icon;
  return (
    <li>
      <Link
        href={item.href}
        onClick={onNavegar}
        className={`group relative flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors ${
          isActive
            ? "bg-verde-50 text-verde-700 active:bg-verde-100/70"
            : "text-ink-500 hover:bg-ink-50 hover:text-ink-800 active:bg-ink-100"
        } ${item.key === "nuevo" && !isActive ? "text-verde-700" : ""}`}
      >
        {isActive ? (
          <span className="absolute left-0 top-1/2 h-4 w-[3px] -translate-y-1/2 rounded-r bg-verde-600" />
        ) : null}
        <Icon className="h-4 w-4" />
        {item.label}
      </Link>
    </li>
  );
}

function Navegacion({
  active,
  esSupervisor,
  esAdmin,
  esDirector,
  onNavegar,
}: {
  active: ClaveNavegacion;
  esSupervisor: boolean;
  esAdmin: boolean;
  esDirector: boolean;
  onNavegar?: () => void;
}) {
  return (
    <nav className="flex-1 overflow-y-auto px-3 py-4">
      {grupos.map((g, i) => {
        const items = g.items.filter((item) => {
          if (esSupervisor && !CLAVES_SUPERVISOR.includes(item.key)) return false;
          if (item.key === "admin") return esAdmin || esDirector;
          if (item.key === "auditoria") return esAdmin;
          return true;
        });
        if (items.length === 0) return null;
        return (
          <div key={g.titulo} className={i > 0 ? "mt-6" : ""}>
            <p className="px-2 pb-2 text-xs font-semibold uppercase tracking-[0.1em] text-ink-400">
              {g.titulo}
            </p>
            <ul className="space-y-1">
              {items.map((item) => (
                <EnlaceItemNavegacion
                  key={item.key}
                  item={item}
                  active={active}
                  onNavegar={onNavegar}
                />
              ))}
            </ul>
          </div>
        );
      })}
    </nav>
  );
}

function BloqueUsuario({
  usuario,
  esSupervisor,
}: {
  usuario: UsuarioSesion;
  esSupervisor: boolean;
}) {
  return (
    <div className="border-t border-ink-200/70 p-3">
      <div className="flex items-center gap-2.5 rounded-lg px-2 py-1.5">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-verde-600 text-xs font-semibold text-white">
          {iniciales(usuario.nombre)}
        </div>
        <div className="min-w-0 flex-1 leading-tight">
          <p className="truncate text-sm font-semibold text-ink-900">
            {usuario.nombre}
          </p>
          <p className="truncate text-xs text-ink-400">
            {esSupervisor
              ? `Supervisor · ${usuario.empresa?.nombre ?? "Sin empresa"}`
              : "Personal municipal"}
          </p>
        </div>
        <form
          onSubmit={async (evento) => {
            evento.preventDefault();
            await limpiarBorradoresLocales(usuario.id).catch(() => {});
            await logout();
          }}
        >
          <button
            type="submit"
            aria-label="Cerrar sesión"
            title="Cerrar sesión"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-ink-400 transition duration-150 hover:bg-ink-100 hover:text-ink-700 active:scale-95"
          >
            <IconoSalir className="h-3.5 w-3.5" />
          </button>
        </form>
      </div>
    </div>
  );
}

export function BarraLateral({
  active,
  rol = "municipal",
  usuario,
  abierto = false,
  onCerrar,
}: {
  active: ClaveNavegacion;
  rol?: Rol;
  usuario: UsuarioSesion;
  abierto?: boolean;
  onCerrar?: () => void;
}) {
  const esSupervisor = rol === "empresa";
  const esAdmin = rol === "municipal" && usuario.cargo === "ADMINISTRADOR";
  const esDirector = rol === "municipal" && usuario.cargo === "DIRECTOR";
  const refCerrar = useRef<HTMLButtonElement>(null);

  // El fondo queda `inert` con el drawer abierto: el foco entra al panel para
  // que el recorrido con Tab no se pierda. Devolverlo al disparador es tarea
  // de quien controla `abierto` (barra superior).
  useEffect(() => {
    if (abierto) refCerrar.current?.focus();
  }, [abierto]);

  return (
    <>
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r border-ink-200/70 bg-surface lg:flex">
        <div className="flex h-14 items-center border-b border-ink-200/70 px-4">
          <Logo size="sm" />
        </div>
        <Navegacion
          active={active}
          esSupervisor={esSupervisor}
          esAdmin={esAdmin}
          esDirector={esDirector}
        />
        <BloqueUsuario usuario={usuario} esSupervisor={esSupervisor} />
      </aside>

      {/* Drawer móvil: permanece montado para animar también el cierre. */}
      <div
        className={`fixed inset-0 z-50 lg:hidden ${
          abierto ? "" : "pointer-events-none"
        }`}
        role="dialog"
        aria-modal="true"
        aria-label="Menú de navegación"
        aria-hidden={!abierto}
        inert={!abierto}
      >
        <div
          className={`absolute inset-0 bg-black/50 transition-opacity duration-200 motion-reduce:transition-none ${
            abierto ? "opacity-100" : "opacity-0"
          }`}
          onClick={onCerrar}
        />
        <div
          className={`absolute left-0 top-0 flex h-full w-72 max-w-[85vw] flex-col border-r border-ink-200/70 bg-surface shadow-drawer transition-transform duration-200 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none ${
            abierto ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <div className="flex h-14 shrink-0 items-center justify-between border-b border-ink-200/70 px-4">
            <Logo size="sm" />
            <button
              ref={refCerrar}
              type="button"
              aria-label="Cerrar menú"
              onClick={onCerrar}
              className="flex h-9 w-9 items-center justify-center rounded-lg text-ink-500 transition duration-150 hover:bg-ink-100 hover:text-ink-700 active:scale-95"
            >
              <IconoCerrar className="h-4 w-4" />
            </button>
          </div>
          <Navegacion
            active={active}
            esSupervisor={esSupervisor}
            esAdmin={esAdmin}
            esDirector={esDirector}
            onNavegar={onCerrar}
          />
          <BloqueUsuario usuario={usuario} esSupervisor={esSupervisor} />
        </div>
      </div>
    </>
  );
}
