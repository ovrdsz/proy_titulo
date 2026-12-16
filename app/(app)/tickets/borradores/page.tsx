import { redirect } from "next/navigation";
import { ListaBorradores } from "@/components/borradores/lista-borradores";
import { IconoMas } from "@/components/iconos";
import { BotonEnlace } from "@/components/ui/boton-enlace";
import { CabeceraPagina } from "@/components/ui/cabecera-pagina";
import { verificarSesion } from "@/lib/sesion";

export default async function BorradoresPage() {
  const usuario = await verificarSesion();
  if (usuario.rol === "EMPRESA") redirect("/tickets");

  return (
    <>
      <CabeceraPagina
        titulo="Borradores"
        descripcion="Tickets que quedaron pendientes de crear. Se guardan mientras completas el formulario."
        acciones={
          <BotonEnlace icon={<IconoMas className="h-4 w-4" />} href="/tickets/nuevo">
            Nuevo ticket
          </BotonEnlace>
        }
      />
      <ListaBorradores usuarioId={usuario.id} />
    </>
  );
}
