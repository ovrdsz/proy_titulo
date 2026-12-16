import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

vi.mock("server-only", () => ({}));

const authMock = vi.hoisted(() => vi.fn());
vi.mock("@/lib/backend-servidor", () => ({
  llamarBackend: () => authMock(),
}));

import { GET } from "./route";

const fetchMock = vi.fn();

function respuestaOk(cuerpo: unknown) {
  return { ok: true, status: 200, json: async () => cuerpo } as Response;
}

function solicitar(lat: string, lon: string) {
  const url = new URL(`http://localhost/api/geocodificacion?lat=${lat}&lon=${lon}`);
  return GET(new Request(url));
}

beforeEach(() => {
  authMock.mockReset();
  authMock.mockResolvedValue(Response.json({ id: 1 }));
});

afterEach(() => {
  vi.unstubAllGlobals();
  fetchMock.mockReset();
});

describe("GET /api/geocodificacion", () => {
  test("exige una sesión válida antes de consultar Photon", async () => {
    vi.stubGlobal("fetch", fetchMock);
    authMock.mockResolvedValue(Response.json({ error: "sesion-expirada" }, { status: 401 }));

    const respuesta = await solicitar("-33.4", "-70.6");

    expect(respuesta.status).toBe(401);
    expect(fetchMock).not.toHaveBeenCalled();
  });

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

  test("consulta Photon con parámetros y UA identificados", async () => {
    vi.stubGlobal("fetch", fetchMock);
    fetchMock.mockResolvedValueOnce(
      respuestaOk({
        features: [
          {
            properties: {
              street: "Av. Principal",
              housenumber: "1220",
              locality: "Centro",
            },
            geometry: {
              type: "Point",
              coordinates: [-70.6534, -33.44214],
            },
          },
        ],
      }),
    );

    const respuesta = await solicitar("-33.442140", "-70.653400");
    const cuerpo = (await respuesta.json()) as {
      direccion: string;
      sector: string;
    };

    expect(cuerpo).toEqual({ direccion: "Av. Principal 1220", sector: "Centro" });
    const [url, init] = fetchMock.mock.calls[0];
    const urlPhoton = new URL(url as string);
    expect(urlPhoton.origin).toBe("https://photon.komoot.io");
    expect(urlPhoton.pathname).toBe("/reverse");
    expect(urlPhoton.searchParams.get("lat")).toBe("-33.442140");
    expect(urlPhoton.searchParams.get("lon")).toBe("-70.653400");
    expect(urlPhoton.searchParams.get("lang")).toBeNull();
    expect((init as RequestInit).headers).toMatchObject({
      "User-Agent": expect.stringContaining("proyecto-muni"),
    });
  });

  test("devuelve null cuando Photon no encuentra el punto", async () => {
    vi.stubGlobal("fetch", fetchMock);
    fetchMock.mockResolvedValueOnce(respuestaOk({ features: [] }));

    const respuesta = await solicitar("-70.4", "-70.5");
    const cuerpo = (await respuesta.json()) as unknown;

    expect(cuerpo).toBeNull();
    expect(respuesta.status).toBe(200);
  });

  test("devuelve 502 cuando Photon no responde", async () => {
    vi.stubGlobal("fetch", fetchMock);
    fetchMock.mockRejectedValueOnce(new TypeError("fetch failed"));

    const respuesta = await solicitar("-33.4", "-70.6");

    expect(respuesta.status).toBe(502);
  });

  test("busca direcciones cuando recibe q", async () => {
    vi.stubGlobal("fetch", fetchMock);
    fetchMock.mockResolvedValueOnce(
      respuestaOk({
        features: [
          {
            properties: {
              osm_type: "W",
              osm_id: 123,
              street: "Av. Principal",
              housenumber: "1220",
              locality: "Centro",
              city: "Nacimiento",
              country: "Chile",
            },
            geometry: {
              type: "Point",
              coordinates: [-70.6534, -33.44214],
            },
          },
        ],
      }),
    );

    const url = new URL(
      "http://localhost/api/geocodificacion?q=Av.%20Principal%201220",
    );
    const respuesta = await GET(new Request(url));
    const cuerpo = (await respuesta.json()) as unknown;

    expect(cuerpo).toEqual([
      {
        id: "W123",
        direccion: "Av. Principal 1220",
        sector: "Centro",
        etiqueta: "Av. Principal 1220, Nacimiento, Chile",
        latitud: -33.44214,
        longitud: -70.6534,
      },
    ]);

    const [urlPhoton] = fetchMock.mock.calls[0];
    const parametros = new URL(urlPhoton as string);
    expect(parametros.pathname).toBe("/api/");
    expect(parametros.searchParams.get("q")).toBe("Av. Principal 1220");
    expect(parametros.searchParams.get("limit")).toBe("5");
    expect(parametros.searchParams.get("countrycode")).toBe("CL");
    expect(parametros.searchParams.get("lang")).toBeNull();
  });
});
