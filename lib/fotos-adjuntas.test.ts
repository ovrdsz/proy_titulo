import { beforeEach, describe, expect, test, vi, type Mock } from "vitest";

import {
  MAX_FOTOS,
  MAX_TAMANO_FOTO,
  MAX_TAMANO_FOTO_ORIGINAL,
} from "./nuevo-ticket";
import { mensajeAvisoFotos, procesarFotos } from "./fotos-adjuntas";
import { redimensionarFoto } from "./redimensionar-foto";

vi.mock("./redimensionar-foto", () => ({
  redimensionarFoto: vi.fn(),
}));

const reducir = redimensionarFoto as Mock;

function archivo(nombre: string, tamano = 1024): File {
  const file = new File(["contenido"], nombre, { type: "image/jpeg" });
  Object.defineProperty(file, "size", { value: tamano });
  return file;
}

function reducida(nombre: string, tamano = 512): File {
  const file = new File(["reducida"], nombre, {
    type: "image/jpeg",
    lastModified: Date.now(),
  });
  Object.defineProperty(file, "size", { value: tamano });
  return file;
}

beforeEach(() => {
  reducir.mockReset();
  reducir.mockImplementation(async (entrada: File) =>
    reducida(entrada.name, 512),
  );
});

describe("procesarFotos", () => {
  test("reduce cada archivo y los devuelve en orden", async () => {
    const resultado = await procesarFotos(
      [archivo("a.jpg"), archivo("b.jpg")],
      MAX_FOTOS,
    );

    expect(resultado.fotos.map((foto) => foto.name)).toEqual([
      "a.jpg",
      "b.jpg",
    ]);
    expect(resultado.descartadasPorTamano).toBe(0);
    expect(resultado.descartadasPorLimite).toBe(0);
    expect(resultado.noProcesadas).toBe(0);
  });

  test("descarta los originales que superan los 25 MB", async () => {
    const resultado = await procesarFotos(
      [archivo("grande.jpg", MAX_TAMANO_FOTO_ORIGINAL + 1)],
      MAX_FOTOS,
    );

    expect(resultado.fotos).toHaveLength(0);
    expect(resultado.descartadasPorTamano).toBe(1);
    expect(reducir).not.toHaveBeenCalled();
  });

  test("respeta los cupos disponibles", async () => {
    const resultado = await procesarFotos(
      [archivo("a.jpg"), archivo("b.jpg"), archivo("c.jpg")],
      2,
    );

    expect(resultado.fotos.map((foto) => foto.name)).toEqual(["a.jpg", "b.jpg"]);
    expect(resultado.descartadasPorLimite).toBe(1);
  });

  test("cuenta aparte las imágenes que no se pueden procesar", async () => {
    reducir.mockRejectedValueOnce(new Error("decode error"));

    const resultado = await procesarFotos([archivo("rota.jpg")], MAX_FOTOS);

    expect(resultado.fotos).toHaveLength(0);
    expect(resultado.noProcesadas).toBe(1);
    expect(resultado.descartadasPorTamano).toBe(0);
  });

  test("descarta la reducida que igual supera los 10 MB", async () => {
    reducir.mockResolvedValueOnce(
      reducida("pesada.jpg", MAX_TAMANO_FOTO + 1),
    );

    const resultado = await procesarFotos([archivo("pesada.jpg")], MAX_FOTOS);

    expect(resultado.fotos).toHaveLength(0);
    expect(resultado.descartadasPorTamano).toBe(1);
  });
});

describe("mensajeAvisoFotos", () => {
  test("no avisa cuando no hay descartes", () => {
    expect(
      mensajeAvisoFotos({
        fotos: [],
        descartadasPorTamano: 0,
        descartadasPorLimite: 0,
        noProcesadas: 0,
      }),
    ).toBeNull();
  });

  test("resume los descartes en singular y plural", () => {
    expect(
      mensajeAvisoFotos({
        fotos: [],
        descartadasPorTamano: 1,
        descartadasPorLimite: 0,
        noProcesadas: 0,
      }),
    ).toBe("Se omitió 1 archivo: 1 por superar los 25 MB.");

    expect(
      mensajeAvisoFotos({
        fotos: [],
        descartadasPorTamano: 1,
        descartadasPorLimite: 2,
        noProcesadas: 0,
      }),
    ).toBe(
      `Se omitieron 3 archivos: 1 por superar los 25 MB y 2 por exceder el máximo de ${MAX_FOTOS} fotografías.`,
    );
  });

  test("menciona las imágenes que no se pudieron procesar", () => {
    expect(
      mensajeAvisoFotos({
        fotos: [],
        descartadasPorTamano: 0,
        descartadasPorLimite: 0,
        noProcesadas: 1,
      }),
    ).toBe("Se omitió 1 archivo: 1 por no poder procesarse.");
  });
});
