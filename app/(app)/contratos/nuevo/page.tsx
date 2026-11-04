import Link from "next/link";
import { IconoVolver } from "@/components/iconos";
import { FormularioContrato } from "@/components/contratos/formulario-contrato";
import { Tarjeta } from "@/components/ui/tarjeta";
import { listarContratos, listarEmpresas } from "@/lib/contratos-servidor";
import { listarSupervisores } from "@/lib/admin-servidor";
import { getRol } from "@/lib/sesion";

export default async function NuevoContratoPage() {
  const rol = await getRol();
  const esSupervisor = rol === "empresa";
  const [empresas, supervisores, contratos] = esSupervisor
    ? [[], [], []]
    : await Promise.all([
        listarEmpresas(),
        listarSupervisores(),
        listarContratos(),
      ]);

  return (
    <>
      <Link
        href="/contratos"
        className="mb-4 inline-flex items-center gap-1.5 text-xs font-medium text-ink-500 transition-colors hover:text-ink-800"
      >
        <IconoVolver className="h-3.5 w-3.5" />
        Volver a contratos
      </Link>

      {esSupervisor ? (
        <Tarjeta className="max-w-xl p-6">
          <p className="text-[13px] font-semibold text-ink-900">
            Su perfil no permite registrar contratos
          </p>
          <p className="mt-1 text-[12px] text-ink-500">
            La administración de contratos y órdenes de compra es una
            atribución exclusiva de los usuarios municipales autorizados.
          </p>
        </Tarjeta>
      ) : (
        <FormularioContrato
          empresas={empresas}
          supervisores={supervisores}
          contratosExistentes={contratos}
        />
      )}
    </>
  );
}
