import { beforeEach, describe, expect, test, vi } from "vitest";

vi.mock("server-only", () => ({}));
const llamarBackend = vi.hoisted(() => vi.fn());
vi.mock("@/lib/backend-servidor", () => ({ llamarBackend }));

import { listarActuacionesRecientes } from "./actuaciones-servidor";

function respuesta(status: number, cuerpo: unknown) {
  return {
    status,
    ok: status >= 200 && status < 300,
    json: async () => cuerpo,
  } as Response;
}

beforeEach(() => llamarBackend.mockReset());

describe("listarActuacionesRecientes", () => {
  test("consulta, mapea y resume", async () => {
    llamarBackend.mockResolvedValue(
      respuesta(200, {
        count: 1,
        next: null,
        previous: null,
        results: [
          {
            id: 9,
            tipo: "RESPUESTA",
            autor: {
              id: 2,
              nombre: "Patricia Muñoz",
              rut: null,
              rol: "EMPRESA",
              empresa: "Constructora Los Andes SpA",
            },
            texto: "Trabajos ejecutados.",
            estado_desde: "ABIERTO",
            estado_hasta: "RESPONDIDO",
            fecha_creacion: new Date().toISOString(),
            ticket: { codigo: "FIS-2026-0147", estado: "RESPONDIDO" },
          },
        ],
      }),
    );

    const actividad = await listarActuacionesRecientes(5);

    expect(llamarBackend).toHaveBeenCalledWith("/api/actuaciones/?page_size=5");
    expect(actividad[0].codigo).toBe("FIS-2026-0147");
    expect(actividad[0].texto).toBe("Trabajos ejecutados.");
    expect(actividad[0].estado).toBe("RESPONDIDO");
  });

  test("devuelve lista vacía si el endpoint falla", async () => {
    llamarBackend.mockResolvedValue(respuesta(502, {}));

    const actividad = await listarActuacionesRecientes();

    expect(actividad).toEqual([]);
  });
});
