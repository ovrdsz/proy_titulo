import { redirect } from "next/navigation";
import { ListaBorradores } from "@/components/borradores/lista-borradores";
import { verificarSesion } from "@/lib/sesion";

export default async function BorradoresPage() {
  const usuario = await verificarSesion();
  if (usuario.rol === "EMPRESA") redirect("/tickets");

  return <ListaBorradores />;
}
