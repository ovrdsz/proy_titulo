import { describe, expect, test } from "vitest";
import {
  CLAVES_CONTRATO,
  construirCuerpoContrato,
  construirCuerpoOrdenCompra,
  contratosDeRut,
  formatearMonto,
  mapearContrato,
  mapearErroresBackend,
  normalizarSeccionContrato,
  validarContrato,
  validarOrdenCompra,
  type ContratoDTO,
} from "./contratos";

const DTO: ContratoDTO = {
  codigo: "CT-2024-018",
  id_licitacion: "1050-12-LR26",
  nombre: "Mejoramiento Avenida Principal, Etapa II",
  empresa_rut: "76.123.456-0",
  empresa_nombre: "Constructora Los Andes SpA",
  fecha_inicio: "2026-01-02",
  fecha_termino: "2026-12-31",
  monto_actual: "45800000.00",
  dias_respuesta_ticket: 3,
  vigente: true,
  ordenes_compra: [
    { codigo: "OC-4500123456", monto: 45800000, fecha: "2026-01-15" },
  ],
  historial_montos: [
    {
      monto_anterior: null,
      monto_nuevo: "45800000.00",
      motivo: "Monto inicial",
      usuario: "Admin",
      creado_en: "2026-01-02T10:30:00-03:00",
    },
  ],
};

const CONTRATO = {
  codigo: "CT-2026-001",
  idLicitacion: "1050-12-LR26",
  nombre: "Contrato de prueba",
  empresaRut: "76.123.456-0",
  fechaInicio: "2026-01-01",
  fechaTermino: "2026-12-31",
  montoActual: "45800000",
  diaRespuestaTicket: "5",
};

describe("mapearContrato", () => {
  test("traduce el DTO y formatea fechas y montos", () => {
    const contrato = mapearContrato(DTO);

    expect(contrato).toEqual({
      codigo: "CT-2024-018",
      idLicitacion: "1050-12-LR26",
      nombre: "Mejoramiento Avenida Principal, Etapa II",
      rutEmpresa: "76.123.456-0",
      empresa: "Constructora Los Andes SpA",
      supervisoresEmpresa: [],
      fechaInicio: "02-01-2026",
      fechaTermino: "31-12-2026",
      fechaTerminoISO: "2026-12-31",
      pendiente: false,
      diaRespuestaTicket: 3,
      vigente: true,
      montoActual: 45800000,
      ordenesCompra: [
        { codigo: "OC-4500123456", monto: 45800000, fecha: "15-01-2026" },
      ],
      historialMontos: [
        {
          montoAnterior: null,
          montoNuevo: 45800000,
          motivo: "Monto inicial",
          usuario: "Admin",
          fecha: "02-01-2026",
        },
      ],
    });
  });

  test("acepta el listado sin órdenes de compra", () => {
    const { ordenes_compra, ...listado } = DTO;

    expect(ordenes_compra).toHaveLength(1);
    expect(mapearContrato(listado).ordenesCompra).toEqual([]);
  });
});

describe("formatearMonto", () => {
  test("usa el formato de pesos chilenos", () => {
    expect(formatearMonto(45800000)).toContain("45.800.000");
  });
});

describe("contratosDeRut", () => {
  test("filtra por empresa y devuelve vacío sin RUT", () => {
    const contratos = [mapearContrato(DTO)];

    expect(contratosDeRut(contratos, "76.123.456-0")).toHaveLength(1);
    expect(contratosDeRut(contratos, "78.456.789-3")).toHaveLength(0);
    expect(contratosDeRut(contratos, "")).toHaveLength(0);
  });
});

describe("normalizarSeccionContrato", () => {
  test("acepta secciones conocidas y vuelve al resumen con valores inválidos", () => {
    expect(normalizarSeccionContrato("ordenes")).toBe("ordenes");
    expect(normalizarSeccionContrato("tickets")).toBe("tickets");
    expect(normalizarSeccionContrato(["ordenes", "tickets"])).toBe("resumen");
    expect(normalizarSeccionContrato("otra")).toBe("resumen");
    expect(normalizarSeccionContrato(undefined)).toBe("resumen");
  });
});

describe("validarContrato", () => {
  test("exige los campos obligatorios", () => {
    const errores = validarContrato({
      codigo: "",
      idLicitacion: "",
      nombre: "",
      empresaRut: "",
      fechaInicio: "",
      fechaTermino: "",
      montoActual: "",
      diaRespuestaTicket: "",
    });

    expect(Object.keys(errores).sort()).toEqual([
      "codigo",
      "diaRespuestaTicket",
      "empresaRut",
      "fechaInicio",
      "fechaTermino",
      "nombre",
    ]);
  });

  test("rechaza término anterior al inicio y días fuera de rango", () => {
    const errores = validarContrato({
      ...CONTRATO,
      fechaInicio: "2026-12-31",
      fechaTermino: "2026-01-01",
      diaRespuestaTicket: "0",
    });

    expect(errores.fechaTermino).toBeDefined();
    expect(errores.diaRespuestaTicket).toBeDefined();
  });

  test("el monto actualizado es opcional pero no puede ser negativo", () => {
    expect(validarContrato({ ...CONTRATO, montoActual: "" })).toEqual({});
    expect(validarContrato({ ...CONTRATO, montoActual: "-1" }).montoActual).toBeDefined();
  });

  test("acepta un contrato completo", () => {
    expect(validarContrato(CONTRATO)).toEqual({});
  });

  test("no exige código cuando la generación es automática", () => {
    expect(validarContrato({ ...CONTRATO, codigo: "" }, true)).toEqual({});
  });
});

describe("validarOrdenCompra", () => {
  test("exige código, fecha y monto mayor a cero", () => {
    expect(
      validarOrdenCompra({ codigo: "", monto: "0", fecha: "" }),
    ).toEqual({
      codigo: "Indica el código de la orden.",
      fecha: "Indica la fecha de la orden.",
      monto: "Indica un monto en pesos, mayor que cero.",
    });
  });

  test("acepta una orden completa", () => {
    expect(
      validarOrdenCompra({
        codigo: "OC-1",
        monto: "1500000",
        fecha: "2026-02-01",
      }),
    ).toEqual({});
  });
});

describe("cuerpos de envío", () => {
  test("convierten el monto y los días a número", () => {
    expect(construirCuerpoContrato(CONTRATO)).toMatchObject({
      codigo: "CT-2026-001",
      id_licitacion: "1050-12-LR26",
      empresa_rut: "76.123.456-0",
      monto_actual: 45800000,
      dias_respuesta_ticket: 5,
    });
    expect(
      construirCuerpoOrdenCompra({
        codigo: " OC-1 ",
        monto: "1500000",
        fecha: "2026-02-01",
      }),
    ).toEqual({ codigo: "OC-1", monto: 1500000, fecha: "2026-02-01" });
  });
});

describe("mapearErroresBackend", () => {
  test("traduce los campos y toma el mensaje general", () => {
    const errores = mapearErroresBackend(
      {
        codigo: ["Ya existe un contrato con este código."],
        non_field_errors: ["No se pudo guardar."],
      },
      CLAVES_CONTRATO,
    );

    expect(errores.codigo).toBe("Ya existe un contrato con este código.");
    expect(errores.general).toBe("No se pudo guardar.");
  });
});
