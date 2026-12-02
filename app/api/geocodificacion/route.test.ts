import { afterEach, describe, expect, test, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { GET } from "./route";

const fetchMock = vi.fn();

function respuestaOk(cuerpo: unknown) {
  return { ok: true, status: 200, json: async () => cuerpo } as Response;
}

function solicitar(lat: string, lon: string) {
  const url = new URL(`http://localhost/api/geocodificacion?lat=${lat}&lon=${lon}`);
  return GET(new Request(url));
}

afterEach(() => {
  vi.unstubAllGlobals();
  fetchMock.mockReset();
});

describe("GET /api/geocodificacion", () => {
  test("rechaza coordenadas fuera de rango", async () => {
    vi.stubGlobal("fetch", fetchMock);

    for (const [lat, lon] of [
      ["-99", "-70"],
      ["33", "-999"],
      ["abc", "-70"],
      ["-33", "xyz"],
    ]) {
      const respuesta = await solicitar(lat, lon);
      expect(respuesta.status).toBe(400);
    }
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test("consulta Nominatim con parámetros y UA identificados", async () => {
    vi.stubGlobal("fetch", fetchMock);
    fetchMock.mockResolvedValueOnce(
      respuestaOk({
        address: { road: "Av. Principal", house_number: "1220", suburb: "Centro" },
      }),
    );

    const respuesta = await solicitar("-33.442140", "-70.653400");
    const cuerpo = (await respuesta.json()) as {
      direccion: string;
      sector: string;
    };

    expect(cuerpo).toEqual({ direccion: "Av. Principal 1220", sector: "Centro" });
    const [url, init] = fetchMock.mock.calls[0];
    const urlNominatim = new URL(url as string);
    expect(urlNominatim.origin).toBe("https://nominatim.openstreetmap.org");
    expect(urlNominatim.pathname).toBe("/reverse");
    expect(urlNominatim.searchParams.get("lat")).toBe("-33.442140");
    expect(urlNominatim.searchParams.get("lon")).toBe("-70.653400");
    expect(urlNominatim.searchParams.get("format")).toBe("jsonv2");
    expect(urlNominatim.searchParams.get("addressdetails")).toBe("1");
    expect(urlNominatim.searchParams.get("layer")).toBe("address");
    expect(urlNominatim.searchParams.get("accept-language")).toBe("es");
    expect((init as RequestInit).headers).toMatchObject({
      "User-Agent": expect.stringContaining("proyecto-muni"),
    });
  });

  test("devuelve null cuando Nominatim no encuentra el punto", async () => {
    vi.stubGlobal("fetch", fetchMock);
    fetchMock.mockResolvedValueOnce(
      respuestaOk({ error: "Unable to geocode" }),
    );

    const respuesta = await solicitar("-70.4", "-70.5");
    const cuerpo = (await respuesta.json()) as unknown;

    expect(cuerpo).toBeNull();
    expect(respuesta.status).toBe(200);
  });

  test("devuelve 502 cuando Nominatim no responde", async () => {
    vi.stubGlobal("fetch", fetchMock);
    fetchMock.mockRejectedValueOnce(new TypeError("fetch failed"));

    const respuesta = await solicitar("-33.4", "-70.6");

    expect(respuesta.status).toBe(502);
  });

  test("busca direcciones cuando recibe q", async () => {
    vi.stubGlobal("fetch", fetchMock);
    fetchMock.mockResolvedValueOnce(
      respuestaOk([
        {
          place_id: 123,
          lat: "-33.44214",
          lon: "-70.6534",
          display_name: "Av. Principal 1220, Nacimiento, Chile",
          address: {
            road: "Av. Principal",
            house_number: "1220",
            suburb: "Centro",
          },
        },
      ]),
    );

    const url = new URL(
      "http://localhost/api/geocodificacion?q=Av.%20Principal%201220",
    );
    const respuesta = await GET(new Request(url));
    const cuerpo = (await respuesta.json()) as unknown;

    expect(cuerpo).toEqual([
      {
        id: "123",
        direccion: "Av. Principal 1220",
        sector: "Centro",
        etiqueta: "Av. Principal 1220, Nacimiento, Chile",
        latitud: -33.44214,
        longitud: -70.6534,
      },
    ]);

    const [urlNominatim] = fetchMock.mock.calls[0];
    const parametros = new URL(urlNominatim as string);
    expect(parametros.pathname).toBe("/search");
    expect(parametros.searchParams.get("q")).toBe("Av. Principal 1220");
    expect(parametros.searchParams.get("limit")).toBe("5");
    expect(parametros.searchParams.get("countrycodes")).toBe("cl");
  });
});
