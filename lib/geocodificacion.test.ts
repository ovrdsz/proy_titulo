import { afterEach, describe, expect, test, vi } from "vitest";
import { geocodificarInversa } from "./geocodificacion";

const fetchMock = vi.fn();

afterEach(() => {
  vi.unstubAllGlobals();
  fetchMock.mockReset();
});

function respuestaOk(cuerpo: unknown): Response {
  return { ok: true, status: 200, json: async () => cuerpo } as Response;
}

describe("geocodificarInversa", () => {
  test("consulta el proxy con latitud y longitud", async () => {
    vi.stubGlobal("fetch", fetchMock);
    fetchMock.mockResolvedValueOnce(
      respuestaOk({ direccion: "Av. Principal 1220", sector: "Centro" }),
    );

    await geocodificarInversa(-33.44214, -70.6534);

    const [url] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/geocodificacion?lat=-33.44214&lon=-70.6534");
  });

  test("devuelve dirección y sector cuando hay resultado", async () => {
    vi.stubGlobal("fetch", fetchMock);
    fetchMock.mockResolvedValueOnce(
      respuestaOk({ direccion: "Av. Principal 1220", sector: "Centro" }),
    );

    const resultado = await geocodificarInversa(-33.44214, -70.6534);

    expect(resultado).toEqual({
      direccion: "Av. Principal 1220",
      sector: "Centro",
    });
  });

  test("devuelve null cuando el proxy responde sin resultado", async () => {
    vi.stubGlobal("fetch", fetchMock);
    fetchMock.mockResolvedValueOnce(respuestaOk({ direccion: "", sector: "" }));

    const resultado = await geocodificarInversa(-33.44214, -70.6534);

    expect(resultado).toBeNull();
  });

  test("devuelve null si el proxy responde con error", async () => {
    vi.stubGlobal("fetch", fetchMock);
    fetchMock.mockResolvedValueOnce(
      { ok: false, status: 502 } as Response,
    );

    const resultado = await geocodificarInversa(-33.44214, -70.6534);

    expect(resultado).toBeNull();
  });

  test("devuelve null si la red falla", async () => {
    vi.stubGlobal("fetch", fetchMock);
    fetchMock.mockRejectedValueOnce(new TypeError("fetch failed"));

    const resultado = await geocodificarInversa(-33.44214, -70.6534);

    expect(resultado).toBeNull();
  });
});
