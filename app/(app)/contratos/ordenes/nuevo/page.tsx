import Link from "next/link";
import { IconoVolver } from "@/components/iconos";
import { FormularioOrdenCompra } from "@/components/contratos/formulario-orden-compra";
import { Tarjeta } from "@/components/ui/tarjeta";
import { listarContratos } from "@/lib/contratos-servidor";
import { getRol } from "@/lib/sesion";

export default async function NuevaOrdenPage({
  searchParams,
}: {
  searchParams: Promise<{ contrato?: string }>;
}) {
  const { contrato: contratoParam } = await searchParams;
  const rol = await getRol();
  const esSupervisor = rol === "empresa";
  const contratos = esSupervisor ? [] : await listarContratos();
  const contratoSeleccionado =
    contratos.find((c) => c.codigo === contratoParam)?.codigo ??
    contratos[0]?.codigo ??
    "";

  return (
    <>
      <Link
        href={
          contratoSeleccionado
            ? `/contratos?contrato=${encodeURIComponent(contratoSeleccionado)}`
            : "/contratos"
        }
        className="mb-4 inline-flex items-center gap-1.5 text-xs font-medium text-ink-500 transition-colors hover:text-ink-800"
      >
        <IconoVolver className="h-3.5 w-3.5" />
        Volver a contratos
      </Link>

      {esSupervisor ? (
        <Tarjeta className="max-w-xl p-6">
          <p className="text-[13px] font-semibold text-ink-900">
            Su perfil no permite registrar órdenes de compra
          </p>
          <p className="mt-1 text-[12px] text-ink-500">
            La administración de contratos y órdenes de compra es una
            atribución exclusiva de los usuarios municipales autorizados.
          </p>
        </Tarjeta>
      ) : contratos.length === 0 ? (
        <Tarjeta className="max-w-xl p-6">
          <p className="text-[13px] font-semibold text-ink-900">
            No hay contratos registrados
          </p>
          <p className="mt-1 text-[12px] text-ink-500">
            Crea primero un contrato para asociarle órdenes de compra.
          </p>
        </Tarjeta>
      ) : (
        <FormularioOrdenCompra
          contratos={contratos}
          contratoSeleccionado={contratoSeleccionado}
        />
      )}
    </>
  );
}
