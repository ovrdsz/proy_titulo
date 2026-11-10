import Link from "next/link";
import { IconoVolver } from "@/components/iconos";
import { Tarjeta } from "@/components/ui/tarjeta";
import {
  listarAreas,
  listarFeriados,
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
  const esSupervisor = usuario.rol === "EMPRESA";
  const esAdmin =
    usuario.rol === "MUNICIPAL" && usuario.cargo === "ADMINISTRADOR";
  const configuracion = esAdmin ? await obtenerConfiguracion() : null;

  const contratos = esSupervisor ? [] : await listarContratos();
  const empresas = esSupervisor ? [] : await listarEmpresas();
  const supervisores = esSupervisor ? [] : await listarSupervisores();
  const areas = esSupervisor ? [] : await listarAreas();
  const prioridades = esSupervisor ? [] : await listarPrioridades();
  const feriados = esSupervisor ? [] : await listarFeriados();

  return (
    <>
      <Link
        href="/tickets"
        className="mb-4 inline-flex items-center gap-1.5 text-xs font-medium text-ink-500 transition-colors hover:text-ink-800"
      >
        <IconoVolver className="h-3.5 w-3.5" />
        Volver al listado
      </Link>

      {esSupervisor ? (
        <Tarjeta className="max-w-xl p-6">
          <p className="text-[13px] font-semibold text-ink-900">
            Su perfil no permite crear tickets
          </p>
          <p className="mt-1 text-[12px] text-ink-500">
            La creación de observaciones de fiscalización es una atribución
            exclusiva de los usuarios municipales autorizados (Administrador,
            Director o inspector municipal).
          </p>
        </Tarjeta>
      ) : areas.length === 0 ? (
        <Tarjeta className="max-w-xl p-6">
          <p className="text-[13px] font-semibold text-ink-900">No tienes un área municipal activa disponible</p>
          <p className="mt-1 text-[12px] text-ink-500">Solicita al administrador que revise tu asignación de área antes de crear tickets.</p>
        </Tarjeta>
      ) : (
        <FormularioNuevoTicket
          creador={usuario.nombre}
          puedeModificarFecha={configuracion?.permitir_modificar_fecha ?? false}
          contratos={contratos}
          empresas={empresas}
          supervisores={supervisores}
          areas={areas.filter((area) => area.activa).map((area) => area.nombre)}
          areaFija={!esAdmin}
          prioridades={prioridades
            .filter((prioridad) => prioridad.activa)
            .map((prioridad) => ({
              codigo: prioridad.codigo,
              nombre: prioridad.nombre,
              dias_habiles: prioridad.dias_habiles,
            }))}
          feriados={feriados
            .filter((feriado) => feriado.activo)
            .map((feriado) => feriado.fecha)}
          borradorInicial={borradorInicial}
        />
      )}
    </>
  );
}
