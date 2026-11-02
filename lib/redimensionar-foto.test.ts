import { afterEach, describe, expect, test, vi, type Mock } from "vitest";

import { heicTo } from "heic-to";
import {
  dimensionesEscaladas,
  esHeic,
  redimensionarFoto,
} from "./redimensionar-foto";

vi.mock("heic-to", () => ({
  isHeic: vi.fn(),
  heicTo: vi.fn(async () => ({
    width: 4000,
    height: 3000,
    close: vi.fn(),
  })),
}));

const convertirHeic = heicTo as unknown as Mock;

function bitmapFalso(ancho: number, alto: number) {
  return { width: ancho, height: alto, close: vi.fn() } as unknown as ImageBitmap;
}

function archivo(bytes: number[], nombre: string, tipo = ""): File {
  return new File([new Uint8Array(bytes)], nombre, { type: tipo });
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("dimensionesEscaladas", () => {
  test("reduce el lado mayor a 1600 conservando la proporción", () => {
    expect(dimensionesEscaladas(4000, 3000)).toEqual({
      ancho: 1600,
      alto: 1200,
    });
    expect(dimensionesEscaladas(3000, 4000)).toEqual({
      ancho: 1200,
      alto: 1600,
    });
  });

  test("no amplía las imágenes pequeñas", () => {
    expect(dimensionesEscaladas(1200, 900)).toEqual({
      ancho: 1200,
      alto: 900,
    });
  });

  test("no falla con dimensiones en cero", () => {
    expect(dimensionesEscaladas(0, 0)).toEqual({ ancho: 0, alto: 0 });
  });
});

describe("esHeic", () => {
  test("detecta por extensión", async () => {
    expect(await esHeic(archivo([1, 2, 3], "IMG_1234.HEIC"))).toBe(true);
    expect(await esHeic(archivo([1, 2, 3], "foto.heif"))).toBe(true);
  });

  test("detecta por tipo MIME", async () => {
    expect(await esHeic(archivo([1, 2, 3], "foto", "image/heic"))).toBe(true);
  });

  test("detecta por los bytes de cabecera", async () => {
    const cabecera = [0, 0, 0, 24, 102, 116, 121, 112, 104, 101, 105, 99];

    expect(await esHeic(archivo(cabecera, "foto.bin"))).toBe(true);
  });

  test("no confunde un JPEG con HEIC", async () => {
    const jpeg = [255, 216, 255, 224, 0, 16, 74, 70, 73, 70, 0, 1];

    expect(await esHeic(archivo(jpeg, "foto.jpg", "image/jpeg"))).toBe(false);
  });
});

describe("redimensionarFoto", () => {
  test("dibuja la imagen escalada y devuelve un JPEG", async () => {
    const bitmap = bitmapFalso(4000, 3000);
    globalThis.createImageBitmap = (async () =>
      bitmap) as unknown as typeof createImageBitmap;

    const dibujar = vi.fn();
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
      drawImage: dibujar,
    } as unknown as CanvasRenderingContext2D);

    const resultado = await redimensionarFoto(
      archivo([1, 2, 3], "IMG_1034.jpg", "image/jpeg"),
    );

    expect(dibujar).toHaveBeenCalledWith(bitmap, 0, 0, 1600, 1200);
    expect(resultado.name).toBe("IMG_1034.jpg");
    expect(resultado.type).toBe("image/jpeg");
    expect(bitmap.close).toHaveBeenCalled();
  });

  test("cambia la extensión a jpg", async () => {
    globalThis.createImageBitmap = (async () =>
      bitmapFalso(800, 600)) as unknown as typeof createImageBitmap;

    const resultado = await redimensionarFoto(
      archivo([1], "captura.png", "image/png"),
    );

    expect(resultado.name).toBe("captura.jpg");
  });

  test("rechaza cuando el navegador no puede preparar el lienzo", async () => {
    globalThis.createImageBitmap = (async () =>
      bitmapFalso(800, 600)) as unknown as typeof createImageBitmap;
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);

    await expect(
      redimensionarFoto(archivo([1], "foto.jpg", "image/jpeg")),
    ).rejects.toThrow("No se pudo procesar la fotografía.");
  });

  test("rechaza cuando la imagen no se puede decodificar", async () => {
    globalThis.createImageBitmap = (async () => {
      throw new Error("decode error");
    }) as unknown as typeof createImageBitmap;

    await expect(
      redimensionarFoto(archivo([1], "foto.jpg", "image/jpeg")),
    ).rejects.toThrow();
  });

  test("convierte HEIC con la librería cuando no hay decodificado nativo", async () => {
    const original = globalThis.createImageBitmap;
    // @ts-expect-error se elimina para simular un navegador sin soporte nativo
    delete globalThis.createImageBitmap;

    try {
      const resultado = await redimensionarFoto(
        archivo([1, 2, 3], "IMG_1234.HEIC"),
      );

      expect(convertirHeic).toHaveBeenCalledWith({
        blob: expect.any(File),
        type: "bitmap",
      });
      expect(resultado.name).toBe("IMG_1234.jpg");
      expect(resultado.type).toBe("image/jpeg");
    } finally {
      globalThis.createImageBitmap = original;
    }
  });
});
