import { describe, expect, test } from "vitest";

import {
  erroresArchivosPorIndice,
  erroresDeArchivos,
  mensajeGeneralDesdeCuerpo,
  mensajeParaEstado,
} from "./errores-envio";

const enviadas = [
  { id: "foto-1", nombre: "IMG_1034.heic" },
  { id: "foto-2", nombre: "IMG_1035.jpg" },
];

const contextoTicket = { registro: "el ticket", permiso: "crear tickets" };

describe("erroresArchivosPorIndice", () => {
  test("asigna el mensaje a la foto de la posición indicada", () => {
    const resultado = erroresArchivosPorIndice(
      {
        fotos: {
          "0": ["Adjunte una imagen válida. El archivo adjunto está dañado."],
        },
      },
      enviadas,
    );

    expect(resultado.porId).toEqual({
      "foto-1":
        "«IMG_1034.heic»: Adjunte una imagen válida. El archivo adjunto está dañado.",
    });
    expect(resultado.general).toBeUndefined();
  });

  test("une varios mensajes de un mismo archivo", () => {
    const resultado = erroresArchivosPorIndice(
      { fotos: { "1": ["Primero.", "Segundo."] } },
      enviadas,
    );

    expect(resultado.porId).toEqual({
      "foto-2": "«IMG_1035.jpg»: Primero. · Segundo.",
    });
  });

  test("un índice fuera de rango no rompe y pasa a mensaje general", () => {
    const resultado = erroresArchivosPorIndice(
      { fotos: { "5": ["Archivo no válido."] } },
      [enviadas[0]],
    );

    expect(resultado.porId).toEqual({});
    expect(resultado.general).toBe("Archivo no válido.");
  });

  test("una lista de textos en fotos va al mensaje general", () => {
    const resultado = erroresArchivosPorIndice(
      { fotos: ["Puedes adjuntar hasta 5 fotografías."] },
      enviadas,
    );

    expect(resultado.porId).toEqual({});
    expect(resultado.general).toBe("Puedes adjuntar hasta 5 fotografías.");
  });

  test("lee los errores de antecedentes con su propia clave", () => {
    const resultado = erroresArchivosPorIndice(
      { adjuntos: { "0": ["«informe.pdf» supera los 10 MB."] } },
      [{ id: "adjunto-1", nombre: "informe.pdf" }],
      "adjuntos",
    );

    expect(resultado.porId).toEqual({
      "adjunto-1": "«informe.pdf»: «informe.pdf» supera los 10 MB.",
    });
  });

  test("sin archivos en el cuerpo no devuelve errores", () => {
    expect(erroresArchivosPorIndice({ detail: "x" }, enviadas)).toEqual({
      porId: {},
    });
    expect(erroresArchivosPorIndice(null, enviadas)).toEqual({ porId: {} });
  });
});

describe("erroresDeArchivos", () => {
  test("separa fotos y antecedentes y avisa que hay errores", () => {
    const resultado = erroresDeArchivos(
      {
        fotos: { "0": ["Imagen dañada."] },
        adjuntos: { "0": ["Formato no permitido."] },
      },
      [enviadas[0]],
      [{ id: "adjunto-1", nombre: "script.exe" }],
    );

    expect(resultado.fotos.porId["foto-1"]).toContain("Imagen dañada.");
    expect(resultado.adjuntos.porId["adjunto-1"]).toContain(
      "Formato no permitido.",
    );
    expect(resultado.hay).toBe(true);
  });

  test("sin errores de archivos devuelve hay en falso", () => {
    const resultado = erroresDeArchivos({ detail: "x" }, enviadas, []);

    expect(resultado.hay).toBe(false);
    expect(resultado.fotos).toEqual({ porId: {} });
    expect(resultado.adjuntos).toEqual({ porId: {} });
  });
});

describe("mensajeGeneralDesdeCuerpo", () => {
  test("toma detail", () => {
    expect(mensajeGeneralDesdeCuerpo({ detail: "No se puede responder." })).toBe(
      "No se puede responder.",
    );
  });

  test("toma el primer texto de non_field_errors", () => {
    expect(
      mensajeGeneralDesdeCuerpo({ non_field_errors: ["Datos incompatibles."] }),
    ).toBe("Datos incompatibles.");
  });

  test("toma error cuando es texto", () => {
    expect(mensajeGeneralDesdeCuerpo({ error: "Revisa el formulario." })).toBe(
      "Revisa el formulario.",
    );
  });

  test("ignora los códigos internos del proxy", () => {
    expect(
      mensajeGeneralDesdeCuerpo({ error: "multipart-invalido" }),
    ).toBeNull();
    expect(mensajeGeneralDesdeCuerpo({ error: "sesion-expirada" })).toBeNull();
  });

  test("devuelve null sin mensaje útil", () => {
    expect(mensajeGeneralDesdeCuerpo({})).toBeNull();
    expect(mensajeGeneralDesdeCuerpo({ detail: "   " })).toBeNull();
    expect(mensajeGeneralDesdeCuerpo(null)).toBeNull();
    expect(mensajeGeneralDesdeCuerpo("texto")).toBeNull();
  });
});

describe("mensajeParaEstado", () => {
  test("500 con referencia la incluye", () => {
    const mensaje = mensajeParaEstado(
      500,
      { error: "error-interno", referencia: "a1b2c3d4" },
      contextoTicket,
    );

    expect(mensaje).toContain("no pudo guardar el ticket");
    expect(mensaje).toContain("Tus datos siguen en el formulario");
    expect(mensaje).toContain("Referencia: a1b2c3d4.");
  });

  test("500 sin cuerpo JSON no muestra referencia", () => {
    const mensaje = mensajeParaEstado(500, null, {
      registro: "los datos",
      permiso: "registrar esta actuación",
    });

    expect(mensaje).toContain("no pudo guardar los datos");
    expect(mensaje).not.toContain("Referencia");
  });

  test("un status desconocido usa el mensaje de error interno", () => {
    expect(mensajeParaEstado(418, null, contextoTicket)).toContain(
      "no pudo guardar el ticket",
    );
  });

  test("413 pide quitar archivos", () => {
    expect(mensajeParaEstado(413, null, contextoTicket)).toContain(
      "Quita alguno",
    );
  });

  test("403 nombra el permiso faltante", () => {
    expect(mensajeParaEstado(403, null, contextoTicket)).toBe(
      "Tu perfil no permite crear tickets.",
    );
  });

  test("401 avisa sesión expirada", () => {
    expect(mensajeParaEstado(401, null, contextoTicket)).toContain(
      "sesión expiró",
    );
  });

  test("502 avisa falta de conexión", () => {
    expect(mensajeParaEstado(502, null, contextoTicket)).toContain(
      "No se pudo conectar",
    );
  });
});
