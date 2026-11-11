import { describe, expect, test } from "vitest";

import {
  datosVacios,
  detalleBorrador,
  fechaBorrador,
  hayCambiosEnDatos,
  hayContenidoBorrador,
  tituloBorrador,
} from "./borradores";

describe("utilidades de borradores", () => {
  test("un formulario con solo prioridad y fecha no es un borrador", () => {
    const datos = {
      ...datosVacios("NORMAL"),
      fechaHora: "2026-10-28T09:30",
    };

    expect(hayContenidoBorrador(datos, 0, 0)).toBe(false);
  });

  test("detecta contenido escrito o archivos", () => {
    const datos = { ...datosVacios(), descripcion: "Fisuras en la calzada." };

    expect(hayContenidoBorrador(datos, 0, 0)).toBe(true);
    expect(hayContenidoBorrador(datosVacios(), 1, 0)).toBe(true);
    expect(hayContenidoBorrador(datosVacios(), 0, 1)).toBe(true);
  });

  test("no cuenta valores precargados como cambios del usuario", () => {
    const iniciales = {
      ...datosVacios("NORMAL"),
      area: "Obras Municipales",
      fechaHora: "2026-10-28T09:30",
    };

    expect(hayCambiosEnDatos({ ...iniciales }, iniciales)).toBe(false);
    expect(
      hayCambiosEnDatos({ ...iniciales, prioridad: "BAJA" }, iniciales),
    ).toBe(false);
    expect(
      hayCambiosEnDatos({ ...iniciales, fechaHora: "2026-11-01T10:00" }, iniciales),
    ).toBe(false);
    expect(
      hayCambiosEnDatos({ ...iniciales, descripcion: "Fisuras." }, iniciales),
    ).toBe(true);
  });

  test("resume título y detalle para el listado", () => {
    const datos = {
      ...datosVacios(),
      empresaRut: "76.123.456-0",
      area: "Obras Municipales",
      descripcion: "  Fisuras   longitudinales en la calzada.  ",
    };

    expect(tituloBorrador(datos)).toBe("Fisuras longitudinales en la calzada.");
    expect(detalleBorrador(datos)).toBe(
      "76.123.456-0 · Obras Municipales",
    );
  });

  test("formatea una fecha inválida sin romper", () => {
    expect(fechaBorrador("no-es-fecha")).toBe("—");
  });
});
