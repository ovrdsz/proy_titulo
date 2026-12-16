import { describe, expect, test } from "vitest";

import {
  esAutorizado,
  puedeCerrarTicket,
  puedeModificarContratos,
} from "./permisos";

describe("permisos por cargo", () => {
  test("administrador y director siempre pueden cerrar", () => {
    expect(puedeCerrarTicket("ADMINISTRADOR", false)).toBe(true);
    expect(puedeCerrarTicket("DIRECTOR", false)).toBe(true);
  });

  test("el inspector solo cierra si es el creador del ticket", () => {
    expect(puedeCerrarTicket("INSPECTOR", true)).toBe(true);
    expect(puedeCerrarTicket("INSPECTOR", false)).toBe(false);
  });

  test("sin cargo (sesión antigua) solo si es creador", () => {
    expect(puedeCerrarTicket(undefined, true)).toBe(true);
    expect(puedeCerrarTicket(undefined, false)).toBe(false);
  });

  test("solo autorizados pueden generar enlaces de consulta", () => {
    expect(esAutorizado("ADMINISTRADOR")).toBe(true);
    expect(esAutorizado("DIRECTOR")).toBe(true);
    expect(esAutorizado("INSPECTOR")).toBe(false);
    expect(esAutorizado(undefined)).toBe(false);
  });

  test("contratos solo los modifica un municipal autorizado", () => {
    expect(
      puedeModificarContratos({ rol: "MUNICIPAL", cargo: "ADMINISTRADOR" }),
    ).toBe(true);
    expect(
      puedeModificarContratos({ rol: "MUNICIPAL", cargo: "DIRECTOR" }),
    ).toBe(true);
    expect(
      puedeModificarContratos({
        rol: "MUNICIPAL",
        cargo: "INSPECTOR",
        puede_modificar_contratos: true,
      }),
    ).toBe(true);
    expect(
      puedeModificarContratos({
        rol: "MUNICIPAL",
        cargo: "INSPECTOR",
        puede_modificar_contratos: false,
      }),
    ).toBe(false);
    expect(
      puedeModificarContratos({
        rol: "EMPRESA",
        cargo: "INSPECTOR",
        puede_modificar_contratos: true,
      }),
    ).toBe(false);
  });
});
