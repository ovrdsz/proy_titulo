import { describe, expect, test, vi } from "vitest";

const almacen = new Map<string, string>([["muni_access", "access-vigente"]]);

vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (nombre: string) =>
      almacen.has(nombre) ? { value: almacen.get(nombre) } : undefined,
    set: (nombre: string, valor: string) => almacen.set(nombre, valor),
    delete: (nombre: string) => almacen.delete(nombre),
  }),
}));

import { llamarBackend } from "./backend-servidor";

const fetchMock = vi.fn();

vi.stubGlobal("fetch", fetchMock);

describe("llamarBackend", () => {
  test("quita las cabeceras de compresión para no truncar el cuerpo", async () => {
    const cuerpo = JSON.stringify({ codigo: "FIS-2026-0001", texto: "x".repeat(3000) });
    fetchMock.mockResolvedValueOnce(
      new Response(cuerpo, {
        status: 201,
        headers: {
          "Content-Type": "application/json",
          "Content-Length": "120",
          "Content-Encoding": "gzip",
        },
      }),
    );

    const respuesta = await llamarBackend("/api/tickets/", { method: "POST" });

    expect(respuesta.status).toBe(201);
    expect(respuesta.headers.get("content-length")).toBeNull();
    expect(respuesta.headers.get("content-encoding")).toBeNull();
    expect(respuesta.headers.get("content-type")).toBe("application/json");
    expect(await respuesta.json()).toEqual({
      codigo: "FIS-2026-0001",
      texto: "x".repeat(3000),
    });
  });

  test("distingue una sesión reemplazada al fallar el refresh", async () => {
    almacen.set("muni_refresh", "refresh-viejo");
    fetchMock
      .mockResolvedValueOnce(new Response(null, { status: 401 }))
      .mockResolvedValueOnce(
        Response.json({ detail: "sesion-reemplazada" }, { status: 401 }),
      );

    const respuesta = await llamarBackend("/api/auth/me/");

    expect(respuesta.status).toBe(401);
    expect(await respuesta.json()).toEqual({ error: "sesion-reemplazada" });
    almacen.delete("muni_refresh");
  });

  test("conserva el estado 204 sin cuerpo", async () => {
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 }));

    const respuesta = await llamarBackend("/api/borradores/1/", { method: "DELETE" });

    expect(respuesta.status).toBe(204);
    expect(respuesta.body).toBeNull();
  });
});
