import { redirect } from "next/navigation";

import { PanelAdmin } from "@/components/admin/panel-admin";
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
      />
      <PanelAdmin datos={await cargarAdmin()} />
    </>
  );
}
