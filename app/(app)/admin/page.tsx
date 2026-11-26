import { redirect } from "next/navigation";

import { PanelAdmin } from "@/components/admin/panel-admin";
import { CabeceraPagina } from "@/components/ui/cabecera-pagina";
import { cargarAdmin } from "@/lib/admin-servidor";
import { verificarSesion } from "@/lib/sesion";

export default async function AdminPage() {
  const usuario = await verificarSesion();
  const esAdministrador =
    usuario.rol === "MUNICIPAL" && usuario.cargo === "ADMINISTRADOR";
  const esDirector =
    usuario.rol === "MUNICIPAL" && usuario.cargo === "DIRECTOR";

  if (!esAdministrador && !esDirector) redirect("/dashboard");

  return (
    <>
      <CabeceraPagina
        titulo="Administración"
        descripcion="Configuración y mantenedores del sistema"
      />
      <PanelAdmin
        datos={await cargarAdmin(!esAdministrador)}
        esDirector={esDirector}
        usuarioId={usuario.id}
      />
    </>
  );
}
