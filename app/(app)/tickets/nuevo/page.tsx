import Link from "next/link";
import { redirect } from "next/navigation";
import { IconoVolver } from "@/components/iconos";
import { CabeceraPagina } from "@/components/ui/cabecera-pagina";
import { Tarjeta } from "@/components/ui/tarjeta";
import {
  listarAreas,
  listarInspectores,
  listarPrioridades,
  listarSupervisores,
} from "@/lib/admin-servidor";
import { obtenerConfiguracion } from "@/lib/configuracion-servidor";
import { listarContratos, listarEmpresas } from "@/lib/contratos-servidor";
import { verificarSesion } from "@/lib/sesion";
import { FormularioNuevoTicket } from "./formulario";

export default async function NuevoTicketPage({
  searchParams,
}: {
  searchParams: Promise<{ borrador?: string | string[] }>;
}) {
  const params = await searchParams;
  const borradorInicial =
    typeof params.borrador === "string" ? params.borrador : undefined;
  const usuario = await verificarSesion();
  if (usuario.rol === "EMPRESA") redirect("/tickets");
  const esAdmin =
    usuario.rol === "MUNICIPAL" && usuario.cargo === "ADMINISTRADOR";
  const puedeElegirArea =
    esAdmin ||
    (usuario.rol === "MUNICIPAL" && usuario.cargo === "DIRECTOR");
  const configuracion = esAdmin ? await obtenerConfiguracion() : null;

  const [contratos, empresas, supervisores, areas, prioridades, inspectores] =
    await Promise.all([
      listarContratos(),
      listarEmpresas(),
      listarSupervisores(),
      listarAreas(),
      listarPrioridades(),
      puedeElegirArea ? listarInspectores() : Promise.resolve([]),
    ]);
  const areasDisponibles = areas.filter((area) => area.activa);
  const areaFija = !puedeElegirArea && areasDisponibles.length === 1;

  return (
    <>
      <Link
        href="/tickets"
        className="mb-4 inline-flex items-center gap-1.5 text-xs font-medium text-ink-500 transition-colors hover:text-ink-800"
      >
        <IconoVolver className="h-3.5 w-3.5" />
        Volver al listado
      </Link>

      <CabeceraPagina
        titulo="Nuevo ticket"
        descripcion="Formulario de creación de observación"
      />

      {areasDisponibles.length === 0 ? (
        <Tarjeta className="max-w-xl p-6">
          <p className="text-sm font-semibold text-ink-900">No tienes un área municipal activa disponible</p>
          <p className="mt-1 text-sm text-ink-500">Solicita al administrador que revise tu asignación de área antes de crear tickets.</p>
        </Tarjeta>
      ) : (
        <FormularioNuevoTicket
          usuarioId={usuario.id}
          creador={usuario.nombre}
          puedeModificarFecha={configuracion?.permitir_modificar_fecha ?? false}
          contratos={contratos}
          empresas={empresas}
          supervisores={supervisores}
          inspectores={inspectores}
          areas={areasDisponibles.map((area) => area.nombre)}
          areaFija={areaFija}
          puedeAsignarResponsable={puedeElegirArea}
          prioridades={prioridades
            .filter((prioridad) => prioridad.activa)
            .map((prioridad) => ({
              codigo: prioridad.codigo,
              nombre: prioridad.nombre,
              dias_habiles: prioridad.dias_habiles,
            }))}
          borradorInicial={borradorInicial}
        />
      )}
    </>
  );
}
