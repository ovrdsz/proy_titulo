import { afterEach, describe, expect, test, vi } from "vitest";
import {
  formatearCoordenadas,
  mensajeErrorUbicacion,
  obtenerUbicacion,
  parsearCoordenadas,
} from "./ubicacion";

interface Posicion {
  coords: { latitude: number; longitude: number; accuracy: number };
}

type Exito = (posicion: Posicion) => void;
type Fallo = (error: { code: number }) => void;

function instalarGeolocacion(
  obtener: (exito: Exito, fallo: Fallo, opciones?: PositionOptions) => void,
): void {
  Object.defineProperty(navigator, "geolocation", {
    value: {
      getCurrentPosition: (
        exito: Exito,
        fallo: Fallo,
        opciones: PositionOptions,
      ) => obtener(exito, fallo, opciones),
    },
    configurable: true,
  });
}

function posicion(
  latitud: number,
  longitud: number,
  precision = 12,
): Posicion {
  return { coords: { latitude: latitud, longitude: longitud, accuracy: precision } };
}

afterEach(() => {
  Object.defineProperty(navigator, "geolocation", {
    value: undefined,
    configurable: true,
  });
  vi.restoreAllMocks();
});

describe("obtenerUbicacion", () => {
  test("entrega latitud, longitud y precisión del GPS", async () => {
    instalarGeolocacion((exito) =>
      exito(posicion(-33.44214, -70.6534, 8)),
    );

    const ubicacion = await obtenerUbicacion();

    expect(ubicacion).toEqual({
      latitud: -33.44214,
      longitud: -70.6534,
      precision: 8,
    });
  });

  test("pasa opciones de alta precisión y tiempo límite al GPS", async () => {
    let opciones: PositionOptions | undefined;
    instalarGeolocacion((exito, _fallo, settings) => {
      opciones = settings;
      exito(posicion(-33.44214, -70.6534));
    });

    await obtenerUbicacion();

    expect(opciones).toEqual({
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 30000,
    });
  });

  test("rechaza con el mensaje de permiso rechazado", async () => {
    instalarGeolocacion((_exito, fallo) => fallo({ code: 1 }));

    await expect(obtenerUbicacion()).rejects.toThrow(
      mensajeErrorUbicacion(1),
    );
  });

  test("rechaza con el mensaje de posición no disponible", async () => {
    instalarGeolocacion((_exito, fallo) => fallo({ code: 2 }));

    await expect(obtenerUbicacion()).rejects.toThrow(
      mensajeErrorUbicacion(2),
    );
  });

  test("rechaza con el mensaje de tiempo agotado", async () => {
    instalarGeolocacion((_exito, fallo) => fallo({ code: 3 }));

    await expect(obtenerUbicacion()).rejects.toThrow(
      mensajeErrorUbicacion(3),
    );
  });

  test("rechaza cuando el navegador no soporta geolocalización", async () => {
    await expect(obtenerUbicacion()).rejects.toThrow(
      mensajeErrorUbicacion(2),
    );
  });
});

describe("formatearCoordenadas", () => {
  test("usa seis decimales separadas por coma", () => {
    expect(formatearCoordenadas(-33.44214, -70.6534)).toBe(
      "-33.442140, -70.653400",
    );
  });
});

describe("parsearCoordenadas", () => {
  test("convierte el texto separado por coma en números", () => {
    expect(parsearCoordenadas("-33.442140, -70.653400")).toEqual({
      latitud: -33.44214,
      longitud: -70.6534,
    });
  });

  test("redondea a siete decimales", () => {
    expect(
      parsearCoordenadas("-37.4642589031209, -72.37326707196166"),
    ).toEqual({
      latitud: -37.4642589,
      longitud: -72.3732671,
    });
  });

  test("rechaza vacíos, textos y rangos fuera de límite", () => {
    expect(parsearCoordenadas()).toBeNull();
    expect(parsearCoordenadas("")).toBeNull();
    expect(parsearCoordenadas("-33.44,")).toBeNull();
    expect(parsearCoordenadas("Av. Principal 1220")).toBeNull();
    expect(parsearCoordenadas("-91, -70")).toBeNull();
    expect(parsearCoordenadas("-33, -181")).toBeNull();
  });
});
