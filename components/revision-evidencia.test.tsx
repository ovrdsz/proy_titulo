import { render, screen } from "@testing-library/react";
import { describe, expect, test, vi } from "vitest";

import type { EventoBitacora } from "@/lib/datos";
import { RevisionEvidencia } from "./revision-evidencia";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));

vi.mock("next/image", async () => {
  const { createElement } = await import("react");
  return {
    default: ({ src, alt }: { src: string; alt: string }) =>
      createElement("img", { src, alt }),
  };
});

const evidencia: EventoBitacora = {
  id: 12,
  tipo: "RESPUESTA",
  autor: "Patricia Muñoz",
  rol: "Supervisor · Constructora Los Andes SpA",
  fecha: "16 mar 2026",
  hora: "10:05",
  texto: "Se retiró el escombro y se repuso la carpeta asfáltica.",
  galeria: [{ id: 5, nombre: "IMG_2041.jpg", url: "/media/x.jpg" }],
  adjuntos: [
    { id: 7, nombre: "informe.pdf", tamano: 2048, url: "/media/informe.pdf" },
  ],
};

function renderPanel(accionesPermitidas: string[], puedeParticipar: boolean) {
  return render(
    <RevisionEvidencia
      codigo="FIS-2026-0147"
      evento={evidencia}
      accionesPermitidas={accionesPermitidas}
      puedeParticipar={puedeParticipar}
      onCerrar={vi.fn()}
    />,
  );
}

describe("RevisionEvidencia", () => {
  test("muestra el mensaje, las fotografías y los antecedentes", () => {
    renderPanel(["CONFORMIDAD"], true);

    expect(
      screen.getByText("Se retiró el escombro y se repuso la carpeta asfáltica."),
    ).toBeDefined();
    expect(
      screen.getByRole("button", { name: /ampliar IMG_2041/i }),
    ).toBeDefined();
    expect(screen.getByRole("link", { name: /informe.pdf/i })).toBeDefined();
  });

  test("ofrece las acciones autorizadas para resolver la subsanación", () => {
    renderPanel(["CONFORMIDAD", "SOLICITUD_SUBSANACION"], true);

    expect(
      screen.getByRole("button", { name: /dar conformidad/i }),
    ).toBeDefined();
    expect(
      screen.getByRole("button", { name: /solicitar nueva subsanación/i }),
    ).toBeDefined();
  });

  test("sin facultad para participar no muestra acciones", () => {
    renderPanel(["CONFORMIDAD"], false);

    expect(
      screen.queryByRole("button", { name: /dar conformidad/i }),
    ).toBeNull();
    expect(screen.queryByText("Resolver subsanación")).toBeNull();
  });

  test("el supervisor revisa la evidencia sin acciones de resolución", () => {
    // El backend entrega acciones vacías al supervisor, aunque participe.
    renderPanel([], true);

    expect(screen.queryByText("Resolver subsanación")).toBeNull();
    expect(
      screen.queryByRole("button", {
        name: /dar conformidad|solicitar nueva subsanación/i,
      }),
    ).toBeNull();
  });

  test("no ofrece cerrar el ticket desde la evidencia", () => {
    renderPanel(["CIERRE", "REAPERTURA"], true);

    expect(
      screen.queryByRole("button", { name: /cerrar ticket|reabrir ticket/i }),
    ).toBeNull();
    expect(screen.queryByText("Resolver subsanación")).toBeNull();
  });
});
