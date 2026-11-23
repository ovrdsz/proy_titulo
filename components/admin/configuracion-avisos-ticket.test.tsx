import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { ConfiguracionAvisosTicket } from "./configuracion-avisos-ticket";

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

describe("ConfiguracionAvisosTicket", () => {
  test("carga los valores y guarda la configuración", async () => {
    fetchMock
      .mockResolvedValueOnce(
        respuesta(200, {
          dias_anticipacion_ticket: 4,
          repetir_avisos_ticket: true,
          frecuencia_avisos_ticket_dias: 2,
        }),
      )
      .mockResolvedValueOnce(
        respuesta(200, {
          dias_anticipacion_ticket: 5,
          repetir_avisos_ticket: false,
          frecuencia_avisos_ticket_dias: 3,
        }),
      );

    render(<ConfiguracionAvisosTicket />);

    const dias = (await screen.findByLabelText(
      /días hábiles de anticipación/i,
    )) as HTMLInputElement;
    const frecuencia = screen.getByLabelText(
      /repetir cada/i,
    ) as HTMLInputElement;
    expect(dias.value).toBe("4");
    expect(frecuencia.value).toBe("2");
    expect(frecuencia.disabled).toBe(false);

    fireEvent.change(dias, { target: { value: "5" } });
    fireEvent.click(
      screen.getByRole("checkbox", { name: /repetir los avisos/i }),
    );
    fireEvent.click(screen.getByRole("button", { name: /guardar avisos/i }));

    await vi.waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(2);
    });
    const [, init] = fetchMock.mock.calls[1];
    expect(init.method).toBe("PATCH");
    expect(JSON.parse(init.body)).toEqual({
      dias_anticipacion_ticket: 5,
      repetir_avisos_ticket: false,
      frecuencia_avisos_ticket_dias: 2,
    });
    expect(await screen.findByText("Avisos guardados")).toBeDefined();
    expect(
      screen.getByText(
        "La configuración de avisos de tickets se guardó correctamente.",
      ),
    ).toBeDefined();
  });

  test("muestra el error en el modal y permite cerrarlo", async () => {
    fetchMock
      .mockResolvedValueOnce(
        respuesta(200, {
          dias_anticipacion_ticket: 2,
          repetir_avisos_ticket: true,
          frecuencia_avisos_ticket_dias: 1,
        }),
      )
      .mockResolvedValueOnce(respuesta(500, { error: "x" }));

    render(<ConfiguracionAvisosTicket />);

    await screen.findByLabelText(/días hábiles de anticipación/i);
    fireEvent.click(screen.getByRole("button", { name: /guardar avisos/i }));

    expect(await screen.findByText("No se pudo guardar")).toBeDefined();
    expect(
      screen.getByRole("button", { name: /^cerrar$/i }),
    ).toBeDefined();
  });
});
