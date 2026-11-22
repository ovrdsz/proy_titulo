import { describe, expect, test } from "vitest";
import {
  MAX_FOTOS,
  agregarFotos,
  calcularVencimiento,
  construirCuerpoTicket,
  formatearFechaHora,
  mapearErroresBackend,
  quitarFoto,
  validarNuevoTicket,
  type ArchivoFoto,
  type DatosNuevoTicket,
} from "./nuevo-ticket";

const datosValidos: DatosNuevoTicket = {
  empresaRut: "76.123.456-0",
  contrato: "CT-2024-018",
  area: "Obras Municipales",
  supervisorRut: "9.876.543-3",
  prioridad: "NORMAL",
  fechaHora: "2026-09-29T09:30",
  descripcion: "Fisuras longitudinales en el tramo repavimentado.",
  direccion: "Av. Principal 1220",
  sector: "",
  referencia: "",
  coordenadas: "",
};

const foto = (id: string): ArchivoFoto => ({
  id,
  nombre: `${id}.jpg`,
  tamano: 1024,
});

describe("calcularVencimiento", () => {
  test("cuenta días hábiles desde el día siguiente al registro", () => {
    expect(calcularVencimiento("2026-09-29T09:30", 5)).toBe("06-10-2026");
  });

  test("salta sábados y domingos", () => {
    expect(calcularVencimiento("2026-09-30T09:30", 5)).toBe("07-10-2026");
    expect(calcularVencimiento("2026-09-28T23:59", 5)).toBe("05-10-2026");
  });

  test("devuelve guion cuando no hay fecha", () => {
    expect(calcularVencimiento("", 5)).toBe("—");
  });
});

describe("formatearFechaHora", () => {
  test("muestra la fecha y hora local en formato legible", () => {
    expect(formatearFechaHora("2026-09-29T09:30")).toBe(
      "29-09-2026, 09:30",
    );
  });

  test("devuelve guion cuando no hay fecha o es inválida", () => {
    expect(formatearFechaHora("")).toBe("—");
    expect(formatearFechaHora("no-es-fecha")).toBe("—");
  });
});

describe("validarNuevoTicket", () => {
  test("no reporta errores con datos completos y al menos una foto", () => {
    expect(validarNuevoTicket(datosValidos, [foto("a")])).toEqual({});
  });

  test("exige empresa, contrato, área, fecha y descripción", () => {
    const errores = validarNuevoTicket(
      {
        ...datosValidos,
        empresaRut: "  ",
        contrato: "",
        area: "",
        supervisorRut: "",
        fechaHora: "",
        descripcion: "   ",
      },
      [foto("a")],
    );

    expect(Object.keys(errores).sort()).toEqual([
      "area",
      "contrato",
      "descripcion",
      "empresaRut",
      "fechaHora",
    ]);
  });

  test("exige la dirección del lugar observado", () => {
    const errores = validarNuevoTicket(
      { ...datosValidos, direccion: "   " },
      [foto("a")],
    );

    expect(errores.direccion).toBe("Indica la dirección del lugar observado.");
  });

  test("exige al menos una fotografía", () => {
    expect(validarNuevoTicket(datosValidos, []).fotos).toBeTruthy();
  });
});

describe("agregarFotos", () => {
  test("agrega las nuevas al final sin mutar la lista original", () => {
    const actuales = [foto("a")];
    const resultado = agregarFotos(actuales, [foto("b"), foto("c")]);

    expect(resultado.map((f) => f.id)).toEqual(["a", "b", "c"]);
    expect(actuales.map((f) => f.id)).toEqual(["a"]);
  });

  test("respeta el máximo de fotografías", () => {
    const actuales = Array.from({ length: MAX_FOTOS - 1 }, (_, i) =>
      foto(`a${i}`),
    );
    const resultado = agregarFotos(actuales, [foto("nueva1"), foto("nueva2")]);

    expect(resultado).toHaveLength(MAX_FOTOS);
    expect(resultado.at(-1)?.id).toBe("nueva1");
  });
});

describe("quitarFoto", () => {
  test("quita la foto indicada y conserva el resto", () => {
    const resultado = quitarFoto([foto("a"), foto("b"), foto("c")], "b");

    expect(resultado.map((f) => f.id)).toEqual(["a", "c"]);
  });
});

describe("construirCuerpoTicket", () => {
  test("mapea los campos y adjunta cada archivo", () => {
    const archivo = new File(["foto"], "IMG_1034.jpg", {
      type: "image/jpeg",
    });
    const informe = new File(["pdf"], "informe.pdf", {
      type: "application/pdf",
    });

    const cuerpo = construirCuerpoTicket(
      datosValidos,
      [
        {
          id: "foto-1",
          nombre: "IMG_1034.jpg",
          tamano: archivo.size,
          url: "blob:x",
          archivo,
        },
      ],
      [{ nombre: "informe.pdf", archivo: informe }],
    );

    expect(cuerpo.get("empresa_rut")).toBe("76.123.456-0");
    expect(cuerpo.get("supervisor_rut")).toBeNull();
    expect(cuerpo.get("contrato")).toBe("CT-2024-018");
    expect(cuerpo.get("area")).toBe("Obras Municipales");
    expect(cuerpo.get("prioridad")).toBe("NORMAL");
    expect(cuerpo.get("fecha_observacion")).toBe("2026-09-29T09:30");
    expect(cuerpo.get("descripcion")).toBe(datosValidos.descripcion);
    expect(cuerpo.getAll("fotos")).toHaveLength(1);
    expect((cuerpo.get("fotos") as File).name).toBe("IMG_1034.jpg");
    expect(cuerpo.getAll("adjuntos")).toHaveLength(1);
    expect((cuerpo.get("adjuntos") as File).name).toBe("informe.pdf");
  });

  test("incluye los campos de ubicación cuando existen", () => {
    const archivo = new File(["foto"], "IMG_1034.jpg", { type: "image/jpeg" });
    const cuerpo = construirCuerpoTicket(
      {
        ...datosValidos,
        direccion: "Av. Principal 1220",
        sector: "Centro",
        referencia: "Frente al estacionamiento",
        coordenadas: "-33.44214, -70.65340",
      },
      [
        {
          id: "foto-1",
          nombre: "IMG_1034.jpg",
          tamano: archivo.size,
          url: "blob:x",
          archivo,
        },
      ],
    );

    expect(cuerpo.get("direccion")).toBe("Av. Principal 1220");
    expect(cuerpo.get("sector")).toBe("Centro");
    expect(cuerpo.get("referencia")).toBe("Frente al estacionamiento");
    expect(cuerpo.get("latitud")).toBe("-33.44214");
    expect(cuerpo.get("longitud")).toBe("-70.6534");
    expect(cuerpo.get("coordenadas")).toBeNull();
  });

  test("omite las coordenadas cuando el texto no es válido", () => {
    const cuerpo = construirCuerpoTicket(
      { ...datosValidos, coordenadas: "Av. Principal 1220" },
      [],
    );

    expect(cuerpo.get("latitud")).toBeNull();
    expect(cuerpo.get("longitud")).toBeNull();
  });
});

describe("mapearErroresBackend", () => {
  test("traduce los campos y toma el primer mensaje", () => {
    const errores = mapearErroresBackend({
      fecha_observacion: ["La fecha y hora no es válida."],
      empresa_rut: "La empresa indicada no existe o está inactiva.",
      supervisor_rut: ["El supervisor no pertenece a la empresa seleccionada."],
      fotos: ["Puedes adjuntar hasta 5 fotografías."],
      adjuntos: ["Puedes adjuntar hasta 5 antecedentes por envío."],
      campo_desconocido: ["nada"],
    });

    expect(errores.fechaHora).toBe("La fecha y hora no es válida.");
    expect(errores.empresaRut).toBe(
      "La empresa indicada no existe o está inactiva.",
    );
    expect(errores.supervisorRut).toBe(
      "El supervisor no pertenece a la empresa seleccionada.",
    );
    expect(errores.fotos).toBe("Puedes adjuntar hasta 5 fotografías.");
    expect(errores.adjuntos).toBe(
      "Puedes adjuntar hasta 5 antecedentes por envío.",
    );
    expect("campo_desconocido" in errores).toBe(false);
  });

  test("lleva detail y non_field_errors al mensaje general", () => {
    expect(mapearErroresBackend({ detail: "No autorizado." })).toEqual({
      general: "No autorizado.",
    });
    expect(
      mapearErroresBackend({ non_field_errors: ["Datos incompatibles."] }),
    ).toEqual({ general: "Datos incompatibles." });
  });

  test("no mapea fotos cuando llegan como objeto por índice", () => {
    const errores = mapearErroresBackend({
      fotos: { "0": ["Adjunte una imagen válida."] },
    });

    expect("fotos" in errores).toBe(false);
  });

  test("ignora respuestas sin forma DRF", () => {
    expect(mapearErroresBackend(null)).toEqual({});
  });
});
