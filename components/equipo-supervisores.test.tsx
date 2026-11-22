import { render, screen } from "@testing-library/react";
import { describe, expect, test } from "vitest";

import { EquipoSupervisores } from "./equipo-supervisores";

const supervisores = [
  { id: 1, nombre: "Carlos Herrera", rut: "9.123.456-7" },
];

describe("EquipoSupervisores", () => {
  test("en modo compacto integra el equipo en una fila neutral", () => {
    render(<EquipoSupervisores supervisores={supervisores} compacto />);

    const titulo = screen.getByText("Supervisores activos de la empresa");

    expect(titulo.parentElement?.className).toContain("bg-ink-50/50");
    expect(screen.getByText(/Carlos Herrera/)).toBeDefined();
  });
});
