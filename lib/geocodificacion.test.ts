import { afterEach, describe, expect, test, vi } from "vitest";
import {
  buscarDirecciones,
  geocodificarInversa,
  mapearResultadoPhoton,
  mapearResultadosBusqueda,
} from "./geocodificacion";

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
    fetchMock.mockResolvedValueOnce({ ok: false, status: 502 } as Response);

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

describe("mapearResultadoPhoton", () => {
  test("convierte una calle de Photon en dirección y sector", () => {
    const resultado = mapearResultadoPhoton({
      features: [
        {
          properties: {
            osm_id: 123,
            name: "Moneda",
            locality: "Centro Histórico",
          },
          geometry: {
            type: "Point",
            coordinates: [-70.6534, -33.4421],
          },
        },
      ],
    });

    expect(resultado).toEqual({
      direccion: "Moneda",
      sector: "Centro Histórico",
    });
  });

  test("devuelve null cuando no hay resultados", () => {
    expect(mapearResultadoPhoton({ features: [] })).toBeNull();
  });
});

describe("mapearResultadosBusqueda", () => {
  test("convierte los resultados de Photon en sugerencias", () => {
    const resultado = mapearResultadosBusqueda({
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
    });

    expect(resultado).toEqual([
      {
        id: "W123",
        direccion: "Av. Principal 1220",
        sector: "Centro",
        etiqueta: "Av. Principal 1220, Nacimiento, Chile",
        latitud: -33.44214,
        longitud: -70.6534,
      },
    ]);
  });

  test("usa el nombre del lugar cuando no hay calle", () => {
    const resultado = mapearResultadosBusqueda({
      features: [
        {
          properties: {
            osm_id: 456,
            name: "Plaza de Nacimiento",
            city: "Nacimiento",
            country: "Chile",
          },
          geometry: {
            type: "Point",
            coordinates: [-70.7, -33.5],
          },
        },
      ],
    });

    expect(resultado[0]).toMatchObject({
      direccion: "Plaza de Nacimiento",
      sector: "",
      etiqueta: "Plaza de Nacimiento, Nacimiento, Chile",
    });
  });

  test("no usa la ciudad ni el municipio como sector", () => {
    const resultado = mapearResultadosBusqueda({
      features: [
        {
          properties: {
            osm_id: 457,
            street: "Calle Nueva",
            city: "Nacimiento",
          },
          geometry: {
            type: "Point",
            coordinates: [-70.7, -33.5],
          },
        },
      ],
    });

    expect(resultado[0].sector).toBe("");
  });

  test("descarta resultados sin coordenadas válidas", () => {
    const resultado = mapearResultadosBusqueda({
      features: [
        {
          properties: {
            osm_id: 789,
            name: "Lugar inválido",
          },
          geometry: {
            coordinates: ["sin dato", -70.7],
          },
        },
        {
          properties: {
            osm_id: 790,
            name: "Lugar válido",
          },
          geometry: {
            coordinates: [-70.7, -33.5],
          },
        },
      ],
    });

    expect(resultado).toHaveLength(1);
    expect(resultado[0].id).toBe("790");
  });
});

describe("buscarDirecciones", () => {
  test("consulta el proxy con la dirección codificada", async () => {
    vi.stubGlobal("fetch", fetchMock);
    fetchMock.mockResolvedValueOnce(
      respuestaOk([
        {
          id: "123",
          direccion: "Av. Principal 1220",
          sector: "Centro",
          etiqueta: "Av. Principal 1220, Nacimiento",
          latitud: -33.44214,
          longitud: -70.6534,
        },
      ]),
    );

    const resultado = await buscarDirecciones("Av. Principal 1220");

    expect(fetchMock.mock.calls[0][0]).toBe(
      "/api/geocodificacion?q=Av.%20Principal%201220",
    );
    expect(resultado).toHaveLength(1);
  });

  test("no consulta si la dirección es muy corta", async () => {
    vi.stubGlobal("fetch", fetchMock);

    const resultado = await buscarDirecciones("Av");

    expect(resultado).toEqual([]);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test("devuelve una lista vacía si el proxy falla", async () => {
    vi.stubGlobal("fetch", fetchMock);
    fetchMock.mockResolvedValueOnce({ ok: false, status: 502 } as Response);

    const resultado = await buscarDirecciones("Av. Principal 1220");

    expect(resultado).toEqual([]);
  });
});
