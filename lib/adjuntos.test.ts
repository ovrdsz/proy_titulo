import { describe, expect, test } from "vitest";

import {
  MAX_ADJUNTOS,
  agregarAdjuntos,
  formatearTamano,
  procesarAdjuntos,
  quitarAdjunto,
  validarAdjunto,
  type AdjuntoSeleccionado,
} from "./adjuntos";

function archivo(nombre: string, tamano = 1024): File {
  const file = new File(["contenido"], nombre, { type: "application/pdf" });
  Object.defineProperty(file, "size", { value: tamano });
  return file;
}

describe("validarAdjunto", () => {
  test("acepta los formatos permitidos sin distinguir mayúsculas", () => {
    for (const nombre of [
      "informe.pdf",
      "anexo.DOCX",
      "planilla.xlsx",
      "datos.CSV",
      "notas.txt",
    ]) {
      expect(validarAdjunto(archivo(nombre))).toBeNull();
    }
  });

  test("rechaza extensiones no permitidas", () => {
    expect(validarAdjunto(archivo("script.exe"))).toBe(
      "«script.exe» no es un formato permitido. Adjunta PDF, Word, Excel, CSV o TXT.",
    );
  });

  test("rechaza archivos sobre 10 MB", () => {
    expect(validarAdjunto(archivo("grande.pdf", 10 * 1024 * 1024 + 1))).toBe(
      "«grande.pdf» supera los 10 MB.",
    );
  });

  test("acepta un archivo de exactamente 10 MB", () => {
    expect(
      validarAdjunto(archivo("justo.pdf", 10 * 1024 * 1024)),
    ).toBeNull();
  });
});

describe("procesarAdjuntos", () => {
  test("separa válidos de rechazados", () => {
    const resultado = procesarAdjuntos(
      [archivo("a.pdf"), archivo("b.exe")],
      5,
    );

    expect(resultado.validos.map((item) => item.name)).toEqual(["a.pdf"]);
    expect(resultado.errores).toHaveLength(1);
    expect(resultado.errores[0]).toContain("no es un formato permitido");
  });

  test("avisa cuando se supera el cupo disponible", () => {
    const resultado = procesarAdjuntos(
      [archivo("a.pdf"), archivo("b.pdf")],
      1,
    );

    expect(resultado.validos.map((item) => item.name)).toEqual(["a.pdf"]);
    expect(resultado.errores).toEqual([
      `Puedes adjuntar hasta ${MAX_ADJUNTOS} antecedentes por envío.`,
    ]);
  });
});

describe("agregarAdjuntos y quitarAdjunto", () => {
  const item = (id: string): AdjuntoSeleccionado => ({
    id,
    nombre: `${id}.pdf`,
    tamano: 1,
    archivo: archivo(`${id}.pdf`),
  });

  test("agrega al final sin mutar y corta en el máximo", () => {
    const actuales = Array.from({ length: MAX_ADJUNTOS - 1 }, (_, indice) =>
      item(`a${indice}`),
    );
    const resultado = agregarAdjuntos(actuales, [item("nueva1"), item("nueva2")]);

    expect(resultado).toHaveLength(MAX_ADJUNTOS);
    expect(resultado.at(-1)?.id).toBe("nueva1");
    expect(actuales).toHaveLength(MAX_ADJUNTOS - 1);
  });

  test("quita el adjunto indicado y conserva el resto", () => {
    const resultado = quitarAdjunto(
      [item("a"), item("b"), item("c")],
      "b",
    );

    expect(resultado.map((adjunto) => adjunto.id)).toEqual(["a", "c"]);
  });
});

describe("formatearTamano", () => {
  test("usa B, KB y MB según corresponda", () => {
    expect(formatearTamano(512)).toBe("512 B");
    expect(formatearTamano(2048)).toBe("2 KB");
    expect(formatearTamano(1.5 * 1024 * 1024)).toBe("1,5 MB");
  });
});
