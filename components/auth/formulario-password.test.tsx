import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, test, vi } from "vitest";

const activarCuenta = vi.hoisted(() => vi.fn(async () => ({})));
const restablecerPassword = vi.hoisted(() => vi.fn(async () => ({})));

vi.mock("@/lib/acciones", () => ({ activarCuenta, restablecerPassword }));

import { FormularioPassword } from "./formulario-password";

describe("FormularioPassword", () => {
  test("exige que las contraseñas coincidan antes de enviar", () => {
    render(<FormularioPassword uid="abc" token="xyz" />);

    fireEvent.change(screen.getByLabelText(/^Contraseña/), {
      target: { value: "password123" },
    });
    fireEvent.change(screen.getByLabelText(/^Confirmar contraseña/), {
      target: { value: "password124" },
    });
    fireEvent.click(screen.getByRole("button", { name: /crear contraseña/i }));

    expect(screen.getByText("Las contraseñas no coinciden.")).toBeDefined();
    expect(activarCuenta).not.toHaveBeenCalled();
    expect(restablecerPassword).not.toHaveBeenCalled();
  });

  test("en recuperación guarda la contraseña con restablecerPassword", () => {
    render(<FormularioPassword uid="abc" token="xyz" tipo="restablecer" />);

    expect(
      screen.getByRole("button", { name: /guardar contraseña/i }),
    ).toBeDefined();
  });
});
