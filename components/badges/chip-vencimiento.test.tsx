import { render, screen } from "@testing-library/react";
import { describe, expect, test } from "vitest";

import { ChipVencimiento } from "./chip-vencimiento";

describe("ChipVencimiento", () => {
  test("usa rojo suave con punto cuando el plazo ya venció", () => {
    const { container } = render(<ChipVencimiento dias={-3} />);
    const chip = screen.getByText("Vencido hace 3 días");

    expect(chip.className).toContain("bg-rojo-50");
    expect(chip.className).toContain("text-rojo");
    expect(container.querySelector('[aria-hidden="true"]')).toBeTruthy();
  });

  test("usa rojo sólido solo cuando vence hoy", () => {
    render(<ChipVencimiento dias={0} />);

    expect(screen.getByText("Vence hoy").className).toContain("bg-rojo-700");
  });
});
