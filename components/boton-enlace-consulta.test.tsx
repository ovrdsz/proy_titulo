import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";

import { BotonEnlaceConsulta } from "./boton-enlace-consulta";

const fetchMock = vi.fn();
beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
  fetchMock.mockReset();
});

function stubPortapapeles(exito = true) {
  const writeText = exito
    ? vi.fn().mockResolvedValue(undefined)
    : vi.fn().mockRejectedValue(new Error("sin permiso"));
  Object.defineProperty(navigator, "clipboard", {
    value: { writeText },
    configurable: true,
  });
  return writeText;
}

describe("BotonEnlaceConsulta", () => {
  test("genera el enlace y lo copia al portapapeles", async () => {
    fetchMock.mockResolvedValue({
      status: 200,
      ok: true,
      json: async () => ({ token: "abc", expira_en_dias: 30 }),
    });
    const writeText = stubPortapapeles();

    render(<BotonEnlaceConsulta codigo="FIS-2026-0147" />);
    fireEvent.click(
      screen.getByRole("button", { name: /generar enlace de consulta/i }),
    );

    await waitFor(() =>
      expect(writeText).toHaveBeenCalledWith(
        expect.stringContaining("/consulta/abc"),
      ),
    );
    expect(await screen.findByText("Enlace copiado")).toBeDefined();
  });

  test("muestra el enlace si no se puede copiar", async () => {
    fetchMock.mockResolvedValue({
      status: 200,
      ok: true,
      json: async () => ({ token: "abc", expira_en_dias: 30 }),
    });
    stubPortapapeles(false);

    render(<BotonEnlaceConsulta codigo="FIS-2026-0147" />);
    fireEvent.click(
      screen.getByRole("button", { name: /generar enlace de consulta/i }),
    );

    expect(await screen.findByText(/\/consulta\/abc/)).toBeDefined();
  });

  test("muestra error si el backend falla", async () => {
    fetchMock.mockResolvedValue({
      status: 500,
      ok: false,
      json: async () => ({}),
    });

    render(<BotonEnlaceConsulta codigo="FIS-2026-0147" />);
    fireEvent.click(
      screen.getByRole("button", { name: /generar enlace de consulta/i }),
    );

    expect((await screen.findByRole("alert")).textContent).toContain(
      "No se pudo generar el enlace",
    );
  });
});
