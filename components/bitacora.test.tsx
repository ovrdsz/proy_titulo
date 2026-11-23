import { render, screen } from "@testing-library/react";
import { describe, expect, test, vi } from "vitest";

import type { EventoBitacora } from "@/lib/datos";
import { Bitacora } from "./bitacora";

vi.mock("next/image", async () => {
  const { createElement } = await import("react");
  return {
    default: ({ src, alt }: { src: string; alt: string }) =>
      createElement("img", { src, alt }),
  };
});

const eventoRespuesta: EventoBitacora = {
  id: 1,
  tipo: "RESPUESTA",
  autor: "Patricia Muñoz",
  rol: "Supervisor · Constructora Los Andes SpA",
  fecha: "16 mar 2026",
  hora: "10:05",
  texto: "Trabajos ejecutados.",
  galeria: [{ id: 5, nombre: "IMG_2041.jpg", url: "/media/x.jpg" }],
};

describe("Bitacora", () => {
  test("muestra autor, texto y galería real", () => {
    render(<Bitacora eventos={[eventoRespuesta]} />);

    expect(screen.getByText("Patricia Muñoz")).toBeDefined();
    expect(screen.getByText("Trabajos ejecutados.")).toBeDefined();
    expect(
      screen.getByRole("button", { name: /ampliar IMG_2041/i }),
    ).toBeDefined();
  });

  test("muestra las iniciales del autor en el nodo", () => {
    render(<Bitacora eventos={[eventoRespuesta]} />);

    expect(screen.getByText("PM")).toBeDefined();
  });

  test("distingue el comentario municipal de la respuesta de la empresa", () => {
    const { container } = render(
      <Bitacora
        eventos={[
          {
            ...eventoRespuesta,
            id: 10,
            tipo: "COMENTARIO",
            galeria: undefined,
          },
          { ...eventoRespuesta, id: 11, galeria: undefined },
        ]}
      />,
    );

    const comentario = container.querySelector(
      '[data-evento-id="10"] .tarjeta-evento',
    );
    const respuesta = container.querySelector(
      '[data-evento-id="11"] .tarjeta-evento',
    );

    expect(comentario?.className).toContain("bg-ink-50/40");
    expect(respuesta?.className).toContain("bg-surface");
  });

  test("muestra la transición de estados", () => {
    render(
      <Bitacora
        eventos={[
          {
            ...eventoRespuesta,
            id: 2,
            tipo: "SOLICITUD_SUBSANACION",
            galeria: undefined,
            estadoDesde: "RESPONDIDO",
            estadoHasta: "REQUIERE_NUEVA_SUBSANACION",
          },
        ]}
      />,
    );

    expect(screen.getByText("RESPONDIDO")).toBeDefined();
    expect(screen.getByText("REQUIERE NUEVA SUBSANACIÓN")).toBeDefined();
    expect(screen.getByText("→")).toBeDefined();
  });

  test("no muestra una transición cuando el estado no cambió", () => {
    render(
      <Bitacora
        eventos={[
          {
            ...eventoRespuesta,
            id: 2,
            tipo: "COMENTARIO",
            galeria: undefined,
            estadoDesde: "SUBSANADO_CONFORME",
            estadoHasta: "SUBSANADO_CONFORME",
          },
        ]}
      />,
    );

    expect(screen.queryByText("SUBSANADO CONFORME")).toBeNull();
    expect(screen.queryByText("→")).toBeNull();
  });

  test("usa fotografías simuladas cuando no hay galería", () => {
    render(
      <Bitacora
        eventos={[
          {
            ...eventoRespuesta,
            id: 3,
            galeria: undefined,
            fotos: ["IMG_9001.jpg"],
          },
        ]}
      />,
    );

    expect(screen.getByText("IMG_9001.jpg")).toBeDefined();
    expect(
      screen.queryByRole("button", { name: /ampliar IMG_9001/i }),
    ).toBeNull();
  });

  test("el texto del evento quiebra palabras largas para no desbordar el ancho", () => {
    const textoLargo = "a".repeat(200);
    render(
      <Bitacora
        eventos={[
          { ...eventoRespuesta, id: 4, galeria: undefined, texto: textoLargo },
        ]}
      />,
    );

    expect(screen.getByText(textoLargo).className).toContain("wrap-break-word");
  });

  test("anima solo los eventos recién llegados", () => {
    const { container } = render(
      <Bitacora
        eventos={[
          { ...eventoRespuesta, id: 8, galeria: undefined },
          { ...eventoRespuesta, id: 9, galeria: undefined },
        ]}
        nuevos={new Set([9])}
      />,
    );

    const anterior = container.querySelector('[data-evento-id="8"]');
    const nuevo = container.querySelector('[data-evento-id="9"]');

    expect(anterior?.className).not.toContain("evento-entrada");
    expect(nuevo?.className).toContain("evento-entrada");
  });

  test("resalta temporalmente solo el evento destacado", () => {
    const { container } = render(
      <Bitacora
        eventos={[
          { ...eventoRespuesta, id: 8, galeria: undefined },
          { ...eventoRespuesta, id: 9, galeria: undefined },
        ]}
        nuevos={new Set([9])}
        destacados={new Set([9])}
      />,
    );

    const anterior = container.querySelector('[data-evento-id="8"]');
    const nuevo = container.querySelector('[data-evento-id="9"]');

    expect(anterior?.className).not.toContain("evento-destacado");
    expect(nuevo?.className).toContain("evento-destacado");
  });

  test("resalta varios eventos a la vez", () => {
    const { container } = render(
      <Bitacora
        eventos={[
          { ...eventoRespuesta, id: 8, galeria: undefined },
          { ...eventoRespuesta, id: 9, galeria: undefined },
        ]}
        nuevos={new Set([8, 9])}
        destacados={new Set([8, 9])}
      />,
    );

    expect(
      container.querySelector('[data-evento-id="8"]')?.className,
    ).toContain("evento-destacado");
    expect(
      container.querySelector('[data-evento-id="9"]')?.className,
    ).toContain("evento-destacado");
  });

  test("sin eventos nuevos no anima nada", () => {
    const { container } = render(<Bitacora eventos={[eventoRespuesta]} />);

    const evento = container.querySelector('[data-evento-id="1"]');

    expect(evento?.className).not.toContain("evento-entrada");
    expect(evento?.className).not.toContain("evento-destacado");
  });
});
