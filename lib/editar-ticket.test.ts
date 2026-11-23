import { describe, expect, test } from "vitest";
import { construirCuerpoEdicion, validarEdicionTicket } from "./editar-ticket";

const datos = {
  empresaRut: "76.123.456-7",
  contrato: "CT-2026-001",
  area: "Obras Municipales",
  prioridad: "NORMAL",
  fechaObservacion: "2026-11-20",
  descripcion: "Bache en la calzada",
  direccion: "Calle Prat 123",
  sector: "Centro",
  referencia: "Frente a la plaza",
  coordenadas: "-37.501, -72.123",
};

describe("editar-ticket", () => {
  test("valida los campos obligatorios", () => {
    const errores = validarEdicionTicket({
      ...datos,
      empresaRut: "",
      descripcion: " ",
      coordenadas: "invalida",
    });

    expect(errores.empresaRut).toBeTruthy();
    expect(errores.descripcion).toBeTruthy();
    expect(errores.coordenadas).toBeTruthy();
  });

  test("construye coordenadas numéricas para el backend", () => {
    expect(construirCuerpoEdicion(datos)).toMatchObject({
      empresa_rut: "76.123.456-7",
      latitud: -37.501,
      longitud: -72.123,
    });
  });

  test("exige inspector al cambiar de área", () => {
    const errores = validarEdicionTicket(
      { ...datos, area: "Medio Ambiente" },
      { areaOriginal: "Obras Municipales", requiereResponsable: true },
    );
    expect(errores.responsableId).toBeTruthy();

    const sinError = validarEdicionTicket(
      { ...datos, area: "Medio Ambiente", responsableId: "7" },
      { areaOriginal: "Obras Municipales", requiereResponsable: true },
    );
    expect(sinError.responsableId).toBeUndefined();
  });

  test("no envía responsable si el área no cambió", () => {
    expect(construirCuerpoEdicion(datos)).not.toHaveProperty("responsable_id");
  });
});
