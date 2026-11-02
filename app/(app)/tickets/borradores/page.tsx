import { ListaBorradores } from "@/components/borradores/lista-borradores";
import { Tarjeta } from "@/components/ui/tarjeta";
import { verificarSesion } from "@/lib/sesion";

export default async function BorradoresPage() {
  const usuario = await verificarSesion();

  if (usuario.rol === "EMPRESA") {
    return (
      <Tarjeta className="max-w-xl p-6">
        <p className="text-[13px] font-semibold text-ink-900">
          Su perfil no permite crear tickets
        </p>
        <p className="mt-1 text-[12px] text-ink-500">
          Los borradores pertenecen a los usuarios municipales autorizados para
          crear observaciones de fiscalización.
        </p>
      </Tarjeta>
    );
  }

  return <ListaBorradores />;
}
