import { PanelAdmin } from "@/components/admin/panel-admin";
import { Tarjeta } from "@/components/ui/tarjeta";
import { cargarAdmin } from "@/lib/admin-servidor";
import { verificarSesion } from "@/lib/sesion";

export default async function AdminPage() {
  const usuario = await verificarSesion();
  const sinAcceso =
    usuario.rol !== "MUNICIPAL" || usuario.cargo !== "ADMINISTRADOR";

  if (sinAcceso) {
    return (
      <Tarjeta className="max-w-xl p-6">
        <p className="text-[13px] font-semibold text-ink-900">
          Su perfil no tiene acceso a la administración
        </p>
        <p className="mt-1 text-[12px] text-ink-500">
          La configuración de usuarios, empresas, áreas, supervisores,
          prioridades, plazos y parámetros generales es una atribución
          exclusiva del administrador de la plataforma.
        </p>
      </Tarjeta>
    );
  }

  const hoy = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Santiago",
  }).format(new Date());

  return <PanelAdmin datos={await cargarAdmin()} hoy={hoy} />;
}
