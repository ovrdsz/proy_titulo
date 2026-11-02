import type { ReactNode } from "react";
import { MarcoApp } from "@/components/layout/marco-app";
import { listarNotificaciones } from "@/lib/notificaciones-servidor";
import { rolInterfaz, verificarSesion } from "@/lib/sesion";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const usuario = await verificarSesion();
  const notificacionesIniciales = await listarNotificaciones();

  return (
    <MarcoApp
      rol={rolInterfaz(usuario.rol)}
      usuario={usuario}
      notificacionesIniciales={notificacionesIniciales}
    >
      {children}
    </MarcoApp>
  );
}
