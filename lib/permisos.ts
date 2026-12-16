import type { CargoMunicipal } from "./datos/tipos";

export function esAutorizado(cargo?: CargoMunicipal): boolean {
  return cargo === "ADMINISTRADOR" || cargo === "DIRECTOR";
}

export function puedeModificarContratos(usuario: {
  rol: string;
  cargo?: string;
  puede_modificar_contratos?: boolean;
}): boolean {
  if (usuario.rol !== "MUNICIPAL") return false;
  return (
    usuario.cargo === "ADMINISTRADOR" ||
    usuario.cargo === "DIRECTOR" ||
    Boolean(usuario.puede_modificar_contratos)
  );
}

export function puedeCerrarTicket(
  cargo: CargoMunicipal | undefined,
  esCreador: boolean,
): boolean {
  return esAutorizado(cargo) || esCreador;
}
