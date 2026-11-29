import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, test, vi } from "vitest";

const solicitarRecuperacion = vi.hoisted(() => vi.fn(async () => ({})));

vi.mock("@/lib/acciones", () => ({ solicitarRecuperacion }));

import { FormularioRecuperacion } from "./formulario-recuperacion";

describe("FormularioRecuperacion", () => {
  test("no envía un correo inválido", () => {
    render(<FormularioRecuperacion />);

    fireEvent.change(screen.getByLabelText("Correo"), {
      target: { value: "sin-arroba" },
    });
    fireEvent.click(screen.getByRole("button", { name: /enviar enlace/i }));

    expect(screen.getByText(/correo válido/i)).toBeDefined();
    expect(solicitarRecuperacion).not.toHaveBeenCalled();
  });
});
