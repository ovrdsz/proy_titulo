import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { ConfiguracionEdicionTicket } from "./configuracion-edicion-ticket";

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

describe("ConfiguracionEdicionTicket", () => {
  test("carga y guarda el plazo de edición", async () => {
    fetchMock
      .mockResolvedValueOnce(respuesta(200, { minutos_edicion_ticket: 15 }))
      .mockResolvedValueOnce(respuesta(200, { minutos_edicion_ticket: 20 }));

    render(<ConfiguracionEdicionTicket />);

    const minutos = (await screen.findByLabelText(
      /plazo en minutos/i,
    )) as HTMLInputElement;
    expect(minutos.value).toBe("15");

    fireEvent.change(minutos, { target: { value: "20" } });
    fireEvent.click(screen.getByRole("button", { name: /guardar plazo/i }));

    await vi.waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(2);
    });
    const [, init] = fetchMock.mock.calls[1];
    expect(init.method).toBe("PATCH");
    expect(JSON.parse(init.body)).toEqual({ minutos_edicion_ticket: 20 });
    expect(await screen.findByText("Plazo de edición guardado")).toBeDefined();
  });

  test("rechaza un plazo fuera del rango", async () => {
    fetchMock.mockResolvedValueOnce(respuesta(200, { minutos_edicion_ticket: 30 }));

    render(<ConfiguracionEdicionTicket />);

    const minutos = (await screen.findByLabelText(
      /plazo en minutos/i,
    )) as HTMLInputElement;
    fireEvent.change(minutos, { target: { value: "0" } });
    fireEvent.submit(screen.getByRole("button", { name: /guardar plazo/i }).closest("form")!);

    expect(await screen.findByText("Usa un plazo entre 1 y 30 minutos.")).toBeDefined();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
