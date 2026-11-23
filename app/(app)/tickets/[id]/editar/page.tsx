import Link from "next/link";
import { redirect } from "next/navigation";
import { FormularioEditarTicket } from "@/components/formulario-editar-ticket";
import { IconoVolver } from "@/components/iconos";
import { CabeceraPagina } from "@/components/ui/cabecera-pagina";
import {
  listarAreas,
  listarInspectores,
  listarPrioridades,
} from "@/lib/admin-servidor";
import { obtenerConfiguracion } from "@/lib/configuracion-servidor";
import { listarContratos, listarEmpresas } from "@/lib/contratos-servidor";
import { verificarSesion } from "@/lib/sesion";
import { obtenerTicket } from "@/lib/tickets-servidor";

export default async function EditarTicketPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const ticket = await obtenerTicket(id);
  if (!ticket) redirect("/tickets");
  if (!ticket.puedeEditar) redirect(`/tickets/${encodeURIComponent(ticket.codigo)}`);

  const usuario = await verificarSesion();
  const esAdmin =
    usuario.rol === "MUNICIPAL" && usuario.cargo === "ADMINISTRADOR";
  const puedeElegirArea =
    esAdmin ||
    (usuario.rol === "MUNICIPAL" && usuario.cargo === "DIRECTOR");
  const [configuracion, contratos, empresas, areas, prioridades, inspectores] =
    await Promise.all([
      esAdmin ? obtenerConfiguracion() : Promise.resolve(null),
      listarContratos(),
      listarEmpresas(),
      listarAreas(),
      listarPrioridades(),
      puedeElegirArea ? listarInspectores() : Promise.resolve([]),
    ]);

  return (
    <>
      <Link
        href={`/tickets/${encodeURIComponent(ticket.codigo)}`}
        className="mb-4 inline-flex items-center gap-1.5 text-xs font-medium text-ink-500 transition-colors hover:text-ink-800"
      >
        <IconoVolver className="h-3.5 w-3.5" />
        Volver al ticket
      </Link>

      <CabeceraPagina
        titulo={`Editar ${ticket.codigo}`}
        descripcion="Corrige los datos de la observación. Cada cambio queda registrado en la bitácora."
      />

      <FormularioEditarTicket
        ticket={ticket}
        empresas={empresas}
        contratos={contratos}
        inspectores={inspectores}
        areas={
          puedeElegirArea
            ? areas.filter((area) => area.activa).map((area) => area.nombre)
            : [ticket.area]
        }
        prioridades={prioridades
          .filter((prioridad) => prioridad.activa)
          .map((prioridad) => ({
            codigo: prioridad.codigo,
            nombre: prioridad.nombre,
            dias_habiles: prioridad.dias_habiles,
          }))}
        puedeModificarFecha={configuracion?.permitir_modificar_fecha ?? false}
        areaFija={!puedeElegirArea}
        puedeAsignarResponsable={puedeElegirArea}
      />
    </>
  );
}
