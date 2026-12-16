import Link from "next/link";
import { redirect } from "next/navigation";
import { IconoVolver } from "@/components/iconos";
import { FormularioOrdenCompra } from "@/components/contratos/formulario-orden-compra";
import { CabeceraPagina } from "@/components/ui/cabecera-pagina";
import { Tarjeta } from "@/components/ui/tarjeta";
import { listarContratos } from "@/lib/contratos-servidor";
import { puedeModificarContratos } from "@/lib/permisos";
import { verificarSesion } from "@/lib/sesion";

export default async function NuevaOrdenPage({
  searchParams,
}: {
  searchParams: Promise<{ contrato?: string }>;
}) {
  const { contrato: contratoParam } = await searchParams;
  const usuario = await verificarSesion();
  if (usuario.rol === "EMPRESA") redirect("/tickets");
  if (!puedeModificarContratos(usuario)) redirect("/contratos");
  const contratos = await listarContratos();
  const contratoSeleccionado =
    contratos.find((c) => c.codigo === contratoParam)?.codigo ??
    contratos[0]?.codigo ??
    "";

  return (
    <div className="mx-auto w-full max-w-3xl">
      <Link
        href={
          contratoSeleccionado
            ? `/contratos/${encodeURIComponent(contratoSeleccionado)}?seccion=ordenes`
            : "/contratos"
        }
        className="mb-4 inline-flex items-center gap-1.5 text-xs font-medium text-ink-500 transition-colors hover:text-ink-800"
      >
        <IconoVolver className="h-3.5 w-3.5" />
        Volver a contratos
      </Link>

      <CabeceraPagina
        titulo="Nueva orden de compra"
        descripcion="Orden asociada al contrato correspondiente"
      />

      {contratos.length === 0 ? (
        <Tarjeta className="max-w-xl p-6">
          <p className="text-sm font-semibold text-ink-900">
            No hay contratos registrados
          </p>
          <p className="mt-1 text-sm text-ink-500">
            Crea primero un contrato para asociarle órdenes de compra.
          </p>
        </Tarjeta>
      ) : (
        <FormularioOrdenCompra
          contratos={contratos}
          contratoSeleccionado={contratoSeleccionado}
        />
      )}
    </div>
  );
}
