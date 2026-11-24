import { redirect } from "next/navigation";

import { PanelAdmin } from "@/components/admin/panel-admin";
import { IconoPortapapeles } from "@/components/iconos";
import { BotonEnlace } from "@/components/ui/boton-enlace";
import { CabeceraPagina } from "@/components/ui/cabecera-pagina";
import { cargarAdmin } from "@/lib/admin-servidor";
import { verificarSesion } from "@/lib/sesion";

export default async function AdminPage() {
  const usuario = await verificarSesion();
  const sinAcceso =
    usuario.rol !== "MUNICIPAL" || usuario.cargo !== "ADMINISTRADOR";

  if (sinAcceso) redirect("/dashboard");

  return (
    <>
      <CabeceraPagina
        titulo="Administración"
        descripcion="Configuración y mantenedores del sistema"
        acciones={
          <BotonEnlace
            href="/admin/auditoria"
            variant="secondary"
            icon={<IconoPortapapeles className="h-4 w-4" />}
          >
            Ver auditoría
          </BotonEnlace>
        }
      />
      <PanelAdmin datos={await cargarAdmin()} />
    </>
  );
}
