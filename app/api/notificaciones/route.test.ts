import { beforeEach, describe, expect, test, vi } from "vitest";

const llamarBackend = vi.hoisted(() => vi.fn());
vi.mock("@/lib/backend-servidor", () => ({ llamarBackend }));

import { GET } from "./route";

function respuesta(status: number, cuerpo: unknown) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => cuerpo,
  } as Response;
}

beforeEach(() => llamarBackend.mockReset());

describe("GET /api/notificaciones", () => {
  test("normaliza la página del backend", async () => {
    llamarBackend.mockResolvedValue(
      respuesta(200, {
        count: 1,
        next: null,
        previous: null,
        no_leidas: 1,
        results: [
          {
            id: 7,
            tipo: "RESPUESTA",
            texto: "El supervisor respondió el ticket FIS-2026-0147.",
            leida: false,
            fecha_creacion: "2026-03-16T14:50:00Z",
            ticket: { codigo: "FIS-2026-0147", estado: "RESPONDIDO" },
          },
        ],
      }),
    );

    const respuestaHttp = await GET(
      new Request("http://localhost/api/notificaciones"),
    );
    const cuerpo = await respuestaHttp.json();

    expect(llamarBackend).toHaveBeenCalledWith(
      "/api/notificaciones/?page_size=20&page=1",
    );
    expect(cuerpo.noLeidas).toBe(1);
    expect(cuerpo.total).toBe(1);
    expect(cuerpo.notificaciones[0].codigo).toBe("FIS-2026-0147");
    expect(cuerpo.notificaciones[0].tipo).toBe("RESPUESTA");
  });

  test("reenvía la página solicitada", async () => {
    llamarBackend.mockResolvedValue(
      respuesta(200, {
        count: 25,
        next: null,
        previous: null,
        no_leidas: 1,
        results: [],
      }),
    );

    await GET(new Request("http://localhost/api/notificaciones?page=2"));

    expect(llamarBackend).toHaveBeenCalledWith(
      "/api/notificaciones/?page_size=20&page=2",
    );
  });

  test("si el backend falla responde vacío con su estado", async () => {
    llamarBackend.mockResolvedValue(respuesta(401, { detail: "sin sesión" }));

    const respuestaHttp = await GET(
      new Request("http://localhost/api/notificaciones"),
    );
    const cuerpo = await respuestaHttp.json();

    expect(respuestaHttp.status).toBe(401);
    expect(cuerpo).toEqual({
      error: "sesion-expirada",
      noLeidas: 0,
      total: 0,
      notificaciones: [],
    });
  });
});
