import type { CargoMunicipal } from "./datos/tipos";

export function esAutorizado(cargo?: CargoMunicipal): boolean {
  return cargo === "ADMINISTRADOR" || cargo === "DIRECTOR";
}

export function puedeCerrarTicket(
  cargo: CargoMunicipal | undefined,
  esCreador: boolean,
): boolean {
  return esAutorizado(cargo) || esCreador;
}
