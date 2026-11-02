import { beforeEach, describe, expect, test, vi } from "vitest";

vi.mock("server-only", () => ({}));
const llamarBackend = vi.hoisted(() => vi.fn());
vi.mock("@/lib/backend-servidor", () => ({ llamarBackend }));

import { listarNotificaciones } from "./notificaciones-servidor";

function respuesta(status: number, cuerpo: unknown) {
  return {
    status,
    ok: status >= 200 && status < 300,
    json: async () => cuerpo,
  } as Response;
}

beforeEach(() => llamarBackend.mockReset());

describe("listarNotificaciones", () => {
  test("consulta y normaliza el panel", async () => {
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
            fecha_creacion: new Date().toISOString(),
            ticket: { codigo: "FIS-2026-0147", estado: "RESPONDIDO" },
          },
        ],
      }),
    );

    const resumen = await listarNotificaciones();

    expect(llamarBackend).toHaveBeenCalledWith(
      "/api/notificaciones/?page_size=20&page=1",
    );
    expect(resumen.noLeidas).toBe(1);
    expect(resumen.total).toBe(1);
    expect(resumen.notificaciones[0].codigo).toBe("FIS-2026-0147");
  });

  test("pide la página indicada", async () => {
    llamarBackend.mockResolvedValue(
      respuesta(200, {
        count: 25,
        next: null,
        previous: null,
        no_leidas: 0,
        results: [],
      }),
    );

    await listarNotificaciones(20, 3);

    expect(llamarBackend).toHaveBeenCalledWith(
      "/api/notificaciones/?page_size=20&page=3",
    );
  });

  test("devuelve panel vacío si el endpoint falla", async () => {
    llamarBackend.mockResolvedValue(respuesta(502, {}));

    const resumen = await listarNotificaciones();

    expect(resumen).toEqual({ noLeidas: 0, total: 0, notificaciones: [] });
  });
});
