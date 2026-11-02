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

import { POST } from "./route";

function peticion(formData: FormData) {
  return { formData: async () => formData } as unknown as Request;
}

function respuesta(status: number, cuerpo: unknown) {
  return {
    status,
    ok: status >= 200 && status < 300,
    json: async () => cuerpo,
    headers: new Headers({ "Content-Type": "application/json" }),
  } as Response;
}

const fetchMock = vi.fn();

beforeEach(() => {
  almacen.clear();
  almacen.set("muni_access", "access-viejo");
  almacen.set("muni_refresh", "refresh-vigente");
  vi.stubGlobal("fetch", fetchMock);
  fetchMock.mockReset();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("POST /api/tickets", () => {
  test("sin cookies responde 401 sesion-expirada", async () => {
    almacen.clear();

    const respuestaHttp = await POST(peticion(new FormData()));
    const cuerpo = await respuestaHttp.json();

    expect(respuestaHttp.status).toBe(401);
    expect(cuerpo.error).toBe("sesion-expirada");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test("reenvía el multipart y devuelve 201 del backend", async () => {
    fetchMock.mockResolvedValueOnce(
      respuesta(201, { codigo: "FIS-2026-0001", numero: 1 }),
    );

    const respuestaHttp = await POST(peticion(new FormData()));
    const cuerpo = await respuestaHttp.json();

    expect(respuestaHttp.status).toBe(201);
    expect(cuerpo.codigo).toBe("FIS-2026-0001");
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toContain("/api/tickets/");
    expect(init.headers.Authorization).toBe("Bearer access-viejo");
  });

  test("refresca el token vencido, guarda el par y reintenta", async () => {
    fetchMock
      .mockResolvedValueOnce(respuesta(401, { detail: "expirado" }))
      .mockResolvedValueOnce(
        respuesta(200, { access: "access-nuevo", refresh: "refresh-nuevo" }),
      )
      .mockResolvedValueOnce(respuesta(201, { codigo: "FIS-2026-0001" }));

    const respuestaHttp = await POST(peticion(new FormData()));

    expect(respuestaHttp.status).toBe(201);
    expect(almacen.get("muni_access")).toBe("access-nuevo");
    expect(almacen.get("muni_refresh")).toBe("refresh-nuevo");
    const llamadas = fetchMock.mock.calls;
    const ultimaLlamada = llamadas[llamadas.length - 1];
    expect(ultimaLlamada[1].headers.Authorization).toBe("Bearer access-nuevo");
  });

  test("si el refresh falla responde 401 sesion-expirada", async () => {
    fetchMock
      .mockResolvedValueOnce(respuesta(401, { detail: "expirado" }))
      .mockResolvedValueOnce(respuesta(401, { detail: "refresh inválido" }));

    const respuestaHttp = await POST(peticion(new FormData()));
    const cuerpo = await respuestaHttp.json();

    expect(respuestaHttp.status).toBe(401);
    expect(cuerpo.error).toBe("sesion-expirada");
  });

  test("si el backend no responde devuelve 502", async () => {
    fetchMock.mockRejectedValueOnce(new TypeError("fetch failed"));

    const respuestaHttp = await POST(peticion(new FormData()));
    const cuerpo = await respuestaHttp.json();

    expect(respuestaHttp.status).toBe(502);
    expect(cuerpo.error).toBe("backend-no-disponible");
  });
});
