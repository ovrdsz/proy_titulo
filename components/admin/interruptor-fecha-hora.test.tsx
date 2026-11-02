import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { InterruptorFechaHora } from "./interruptor-fecha-hora";

function respuesta(status: number, cuerpo: unknown) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => cuerpo,
  } as Response;
}

const fetchMock = vi.fn();

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
  fetchMock.mockReset();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("InterruptorFechaHora", () => {
  test("muestra el estado guardado en el backend", async () => {
    fetchMock.mockResolvedValueOnce(
      respuesta(200, { permitir_modificar_fecha: true }),
    );

    render(<InterruptorFechaHora />);

    const interruptor = await screen.findByRole("switch");
    expect(interruptor.getAttribute("aria-checked")).toBe("true");
    expect(interruptor).toHaveProperty("disabled", false);
  });

  test("activa la opción y envía el cambio al backend", async () => {
    fetchMock
      .mockResolvedValueOnce(
        respuesta(200, { permitir_modificar_fecha: false }),
      )
      .mockResolvedValueOnce(
        respuesta(200, { permitir_modificar_fecha: true }),
      );

    render(<InterruptorFechaHora />);

    const interruptor = await screen.findByRole("switch");
    expect(interruptor.getAttribute("aria-checked")).toBe("false");

    fireEvent.click(interruptor);

    await vi.waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(2);
      expect(interruptor.getAttribute("aria-checked")).toBe("true");
    });
    const [, init] = fetchMock.mock.calls[1];
    expect(init.method).toBe("PATCH");
    expect(JSON.parse(init.body)).toEqual({ permitir_modificar_fecha: true });
  });

  test("revierte el cambio si el backend falla", async () => {
    fetchMock
      .mockResolvedValueOnce(
        respuesta(200, { permitir_modificar_fecha: false }),
      )
      .mockResolvedValueOnce(respuesta(500, { error: "x" }));

    render(<InterruptorFechaHora />);

    const interruptor = await screen.findByRole("switch");
    fireEvent.click(interruptor);

    expect(
      await screen.findByText(/no se pudo guardar el cambio/i),
    ).toBeDefined();
    expect(interruptor.getAttribute("aria-checked")).toBe("false");
  });
});
