import { beforeEach, describe, expect, test, vi } from "vitest";

const llamarBackend = vi.hoisted(() => vi.fn());
vi.mock("@/lib/backend-servidor", () => ({ llamarBackend }));

import { POST } from "./route";

function peticion(cuerpo: unknown): Request {
  return { json: async () => cuerpo } as unknown as Request;
}

beforeEach(() => llamarBackend.mockReset());

describe("POST /api/notificaciones/marcar-leidas", () => {
  test("reenvía el cuerpo al backend como JSON", async () => {
    llamarBackend.mockResolvedValue({ status: 200 } as Response);

    await POST(peticion({ ids: [3] }));

    expect(llamarBackend).toHaveBeenCalledWith(
      "/api/notificaciones/marcar-leidas/",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: [3] }),
      },
    );
  });

  test("cuerpo inválido se envía como objeto vacío", async () => {
    llamarBackend.mockResolvedValue({ status: 200 } as Response);

    await POST({
      json: async () => {
        throw new Error("sin cuerpo");
      },
    } as unknown as Request);

    expect(JSON.parse(llamarBackend.mock.calls[0][1].body)).toEqual({});
  });
});
