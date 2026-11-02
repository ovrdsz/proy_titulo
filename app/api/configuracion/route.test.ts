import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

const almacen = vi.hoisted(() => new Map<string, string>());

vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (nombre: string) =>
      almacen.has(nombre) ? { value: almacen.get(nombre) } : undefined,
    set: (nombre: string, valor: string) => almacen.set(nombre, valor),
    delete: (nombre: string) => almacen.delete(nombre),
  }),
}));

import { GET, PATCH } from "./route";

function respuesta(status: number, cuerpo: unknown) {
  return {
    status,
    ok: status >= 200 && status < 300,
    json: async () => cuerpo,
    headers: new Headers({ "Content-Type": "application/json" }),
  } as Response;
}

function peticion(cuerpo: unknown) {
  return { json: async () => cuerpo } as unknown as Request;
}

const fetchMock = vi.fn();

beforeEach(() => {
  almacen.clear();
  almacen.set("muni_access", "access-vigente");
  almacen.set("muni_refresh", "refresh-vigente");
  vi.stubGlobal("fetch", fetchMock);
  fetchMock.mockReset();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("GET /api/configuracion", () => {
  test("sin cookies responde 401 sesion-expirada", async () => {
    almacen.clear();

    const respuestaHttp = await GET();
    const cuerpo = await respuestaHttp.json();

    expect(respuestaHttp.status).toBe(401);
    expect(cuerpo.error).toBe("sesion-expirada");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test("reenvía el token y devuelve la configuración", async () => {
    fetchMock.mockResolvedValueOnce(
      respuesta(200, { permitir_modificar_fecha: true }),
    );

    const respuestaHttp = await GET();
    const cuerpo = await respuestaHttp.json();

    expect(respuestaHttp.status).toBe(200);
    expect(cuerpo.permitir_modificar_fecha).toBe(true);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toContain("/api/configuracion/");
    expect(init.headers.Authorization).toBe("Bearer access-vigente");
  });
});

describe("PATCH /api/configuracion", () => {
  test("reenvía el JSON de la configuración", async () => {
    fetchMock.mockResolvedValueOnce(
      respuesta(200, { permitir_modificar_fecha: true }),
    );

    const respuestaHttp = await PATCH(
      peticion({ permitir_modificar_fecha: true }),
    );
    const cuerpo = await respuestaHttp.json();

    expect(respuestaHttp.status).toBe(200);
    expect(cuerpo.permitir_modificar_fecha).toBe(true);
    const [, init] = fetchMock.mock.calls[0];
    expect(init.method).toBe("PATCH");
    expect(init.headers["Content-Type"]).toBe("application/json");
    expect(JSON.parse(init.body)).toEqual({
      permitir_modificar_fecha: true,
    });
  });

  test("responde 400 si el cuerpo no es JSON", async () => {
    const peticionInvalida = {
      json: async () => {
        throw new Error("json inválido");
      },
    } as unknown as Request;

    const respuestaHttp = await PATCH(peticionInvalida);
    const cuerpo = await respuestaHttp.json();

    expect(respuestaHttp.status).toBe(400);
    expect(cuerpo.error).toBe("json-invalido");
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
