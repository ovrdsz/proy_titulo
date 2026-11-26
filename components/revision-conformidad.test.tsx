import { render, screen } from "@testing-library/react";
import { describe, expect, test, vi } from "vitest";

import type { EventoBitacora } from "@/lib/datos";
import { RevisionConformidad } from "./revision-conformidad";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));

vi.mock("next/image", async () => {
  const { createElement } = await import("react");
  return {
    default: ({ src, alt }: { src: string; alt: string }) =>
      createElement("img", { src, alt }),
  };
});

const conformidad: EventoBitacora = {
  id: 20,
  tipo: "CONFORMIDAD",
  autor: "Carolina Vega",
  rol: "Usuario municipal",
  fecha: "17 mar 2026",
  hora: "09:20",
  texto: "Verificado en terreno.",
  galeria: [{ id: 5, nombre: "IMG_2041.jpg", url: "/media/x.jpg" }],
  adjuntos: [
    { id: 7, nombre: "informe.pdf", tamano: 2048, url: "/media/informe.pdf" },
  ],
  estadoDesde: "RESPONDIDO",
  estadoHasta: "SUBSANADO_CONFORME",
};

function renderPanel(accionesPermitidas: string[], puedeParticipar: boolean) {
  return render(
    <RevisionConformidad
      codigo="FIS-2026-0147"
      evento={conformidad}
      accionesPermitidas={accionesPermitidas}
      puedeParticipar={puedeParticipar}
      onCerrar={vi.fn()}
    />,
  );
}

describe("RevisionConformidad", () => {
  test("muestra el detalle de la conformidad", () => {
    renderPanel(["CIERRE"], true);

    expect(screen.getByText("Verificado en terreno.")).toBeDefined();
    expect(
      screen.getByRole("button", { name: /ampliar IMG_2041/i }),
    ).toBeDefined();
    expect(screen.getByRole("link", { name: /informe.pdf/i })).toBeDefined();
    expect(screen.getByText("RESPONDIDO")).toBeDefined();
    expect(screen.getAllByText("SUBSANADO CONFORME").length).toBeGreaterThan(0);
  });

  test("ofrece retirar la conformidad y cerrar el ticket", () => {
    renderPanel(["SOLICITUD_SUBSANACION", "CIERRE"], true);

    expect(
      screen.getByRole("button", { name: /solicitar nueva subsanación/i }),
    ).toBeDefined();
    expect(
      screen.getByRole("button", { name: /cerrar ticket/i }),
    ).toBeDefined();
  });

  test("sin facultad para participar no muestra acciones", () => {
    renderPanel(["SOLICITUD_SUBSANACION", "CIERRE"], false);

    expect(screen.queryByText("Resolver conformidad")).toBeNull();
    expect(
      screen.queryByRole("button", { name: /solicitar nueva subsanación/i }),
    ).toBeNull();
  });

  test("no muestra acciones ajenas a la conformidad", () => {
    renderPanel(["CONFORMIDAD", "REAPERTURA"], true);

    expect(screen.queryByText("Resolver conformidad")).toBeNull();
    expect(
      screen.queryByRole("button", {
        name: /dar conformidad|reabrir ticket/i,
      }),
    ).toBeNull();
  });
});
