import { render, screen } from "@testing-library/react";
import { describe, expect, test } from "vitest";

import type { Contrato } from "@/lib/datos/tipos";
import { EtiquetaVigencia } from "./etiqueta-vigencia";

const base: Contrato = {
  codigo: "CT-2025-001",
  idLicitacion: "",
  nombre: "Contrato de prueba",
  rutEmpresa: "76.123.456-7",
  empresa: "Empresa de prueba",
  fechaInicio: "01-01-2025",
  fechaTermino: "31-12-2025",
  diaRespuestaTicket: 5,
  vigente: true,
  montoActual: null,
  ordenesCompra: [],
  historialMontos: [],
};

describe("EtiquetaVigencia", () => {
  test("usa la misma familia de chip que los estados de ticket", () => {
    const { container } = render(<EtiquetaVigencia contrato={base} />);
    const chip = container.firstElementChild;

    expect(chip?.className).toContain("bg-verde-50");
    expect(chip?.className).toContain("text-verde");
    expect(container.querySelector(".bg-verde")).toBeTruthy();
  });

  test("distingue pendiente de terminado", () => {
    const { rerender } = render(
      <EtiquetaVigencia
        contrato={{ ...base, vigente: false, pendiente: true }}
      />,
    );
    expect(screen.getByText("PENDIENTE DE INICIO")).toBeTruthy();

    rerender(<EtiquetaVigencia contrato={{ ...base, vigente: false }} />);
    expect(screen.getByText("TERMINADO")).toBeTruthy();
  });
});
