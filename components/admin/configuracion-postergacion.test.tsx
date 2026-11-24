import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { ConfiguracionPostergacion } from "./configuracion-postergacion";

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

describe("ConfiguracionPostergacion", () => {
  test("carga y guarda el máximo dentro del plazo mayor", async () => {
    fetchMock
      .mockResolvedValueOnce(respuesta(200, { dias_maximos_postergacion: 7 }))
      .mockResolvedValueOnce(respuesta(200, { dias_maximos_postergacion: 8 }));

    render(<ConfiguracionPostergacion maximoPrioridad={10} />);

    const dias = (await screen.findByLabelText(
      /máximo de días hábiles/i,
    )) as HTMLInputElement;
    expect(dias.value).toBe("7");

    fireEvent.change(dias, { target: { value: "8" } });
    fireEvent.click(screen.getByRole("button", { name: /guardar máximo/i }));

    await vi.waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(2);
    });
    const [, init] = fetchMock.mock.calls[1];
    expect(init.method).toBe("PATCH");
    expect(JSON.parse(init.body)).toEqual({ dias_maximos_postergacion: 8 });
    expect(
      await screen.findByText("Máximo de postergación guardado"),
    ).toBeDefined();
  });

  test("rechaza un valor mayor que el plazo de las prioridades", async () => {
    fetchMock.mockResolvedValueOnce(
      respuesta(200, { dias_maximos_postergacion: 5 }),
    );

    render(<ConfiguracionPostergacion maximoPrioridad={5} />);

    const dias = (await screen.findByLabelText(
      /máximo de días hábiles/i,
    )) as HTMLInputElement;
    fireEvent.change(dias, { target: { value: "6" } });
    fireEvent.submit(
      screen.getByRole("button", { name: /guardar máximo/i }).closest("form")!,
    );

    expect(
      await screen.findByText("Usa un plazo entre 1 y 5 días hábiles."),
    ).toBeDefined();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
