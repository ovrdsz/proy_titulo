import { beforeEach, describe, expect, test, vi } from "vitest";

const llamarBackend = vi.hoisted(() => vi.fn());
vi.mock("@/lib/backend-servidor", () => ({ llamarBackend }));

const obtenerBitacora = vi.hoisted(() => vi.fn());
vi.mock("@/lib/tickets-servidor", () => ({ obtenerBitacora }));

import { GET, POST } from "./route";

function peticion(formData: FormData) {
  return { formData: async () => formData } as unknown as Request;
}

const params = Promise.resolve({ codigo: "FIS-2026-0147" });

beforeEach(() => {
  llamarBackend.mockReset();
  obtenerBitacora.mockReset();
});

describe("POST /api/tickets/[codigo]/actuaciones", () => {
  test("reenvía el multipart al backend", async () => {
    llamarBackend.mockResolvedValue({ status: 201 } as Response);
    const formData = new FormData();
    formData.set("tipo", "COMENTARIO");
    formData.set("texto", "Hola");

    await POST(peticion(formData), { params });

    expect(llamarBackend).toHaveBeenCalledWith(
      "/api/tickets/FIS-2026-0147/actuaciones/",
      { method: "POST", body: formData },
    );
  });

  test("multipart inválido responde 400", async () => {
    const respuesta = await POST(
      {
        formData: async () => {
          throw new Error("boom");
        },
      } as unknown as Request,
      { params },
    );

    expect(respuesta.status).toBe(400);
  });
});

describe("GET /api/tickets/[codigo]/actuaciones", () => {
  const evento = { id: 10, tipo: "COMENTARIO", texto: "Nota." };

  test("devuelve las actuaciones y el estado del ticket", async () => {
    obtenerBitacora.mockResolvedValue({ actuaciones: [evento], estado: "ABIERTO" });

    const respuesta = await GET({} as Request, { params });

    expect(obtenerBitacora).toHaveBeenCalledWith("FIS-2026-0147");
    expect(respuesta.status).toBe(200);
    expect(await respuesta.json()).toEqual({
      actuaciones: [evento],
      estado: "ABIERTO",
    });
  });

  test("responde 404 cuando el ticket no existe", async () => {
    obtenerBitacora.mockResolvedValue(null);

    const respuesta = await GET({} as Request, { params });

    expect(respuesta.status).toBe(404);
  });

  test("responde 502 cuando el backend falla", async () => {
    obtenerBitacora.mockRejectedValue(new Error("boom"));

    const respuesta = await GET({} as Request, { params });

    expect(respuesta.status).toBe(502);
  });
});
