import Link from "next/link";
import { redirect } from "next/navigation";
import { IconoVolver } from "@/components/iconos";
import { FormularioContrato } from "@/components/contratos/formulario-contrato";
import { CabeceraPagina } from "@/components/ui/cabecera-pagina";
import {
  listarContratos,
  listarEmpresas,
  obtenerConfiguracionCodigoContrato,
} from "@/lib/contratos-servidor";
import { listarSupervisores } from "@/lib/admin-servidor";
import { puedeModificarContratos } from "@/lib/permisos";
import { verificarSesion } from "@/lib/sesion";

export default async function NuevoContratoPage() {
  const usuario = await verificarSesion();
  if (usuario.rol === "EMPRESA") redirect("/tickets");
  if (!puedeModificarContratos(usuario)) redirect("/contratos");
  const [empresas, supervisores, contratos, codigo] = await Promise.all([
    listarEmpresas(),
    listarSupervisores(),
    listarContratos(),
    obtenerConfiguracionCodigoContrato(),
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

      <CabeceraPagina
        titulo="Nuevo contrato"
        descripcion="Registro de contrato fiscalizado"
      />

      <FormularioContrato
        empresas={empresas}
        supervisores={supervisores}
        contratosExistentes={contratos}
        codigoAutomatico={codigo.codigoAutomatico}
        codigoPlantilla={codigo.codigoPlantilla}
      />
    </>
  );
}
