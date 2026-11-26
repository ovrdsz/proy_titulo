import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, test, vi } from "vitest";

import type { EventoBitacora } from "@/lib/datos";
import { Bitacora } from "./bitacora";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));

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

const eventoConformidad: EventoBitacora = {
  id: 20,
  tipo: "CONFORMIDAD",
  autor: "Carolina Vega",
  rol: "Usuario municipal",
  fecha: "17 mar 2026",
  hora: "09:20",
  texto: "Verificado en terreno.",
  estadoDesde: "RESPONDIDO",
  estadoHasta: "SUBSANADO_CONFORME",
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

  test("distingue el comentario municipal de la respuesta de la empresa", () => {    const { container } = render(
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
    const { container } = render(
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
    expect(
      container.querySelector('[data-evento-id="2"] .tarjeta-evento')?.className,
    ).toContain("border-2");
  });

  test("separa el plazo extendido en campos legibles", () => {
    render(
      <Bitacora
        eventos={[
          {
            ...eventoRespuesta,
            id: 5,
            tipo: "SOLICITUD_SUBSANACION",
            galeria: undefined,
            estadoDesde: "RESPONDIDO",
            estadoHasta: "REQUIERE_NUEVA_SUBSANACION",
            texto:
              "Falta acreditar el espesor de la carpeta asfáltica.\n\nPlazo extendido: 4 días hábiles desde la fecha de la solicitud. Vencimiento anterior: 30-11-2026. Nuevo vencimiento: 01-12-2026.",
          },
        ]}
      />,
    );

    expect(
      screen.getByText("Falta acreditar el espesor de la carpeta asfáltica."),
    ).toBeDefined();
    expect(screen.getByText("Plazo extendido")).toBeDefined();
    expect(screen.getByText("4 días hábiles")).toBeDefined();
    expect(screen.getByText("30-11-2026")).toBeDefined();
    expect(screen.getByText("01-12-2026")).toBeDefined();
  });

  test("muestra cada cambio de una edición en su propia fila", () => {
    render(
      <Bitacora
        eventos={[
          {
            ...eventoRespuesta,
            id: 6,
            tipo: "EDICION",
            galeria: undefined,
            texto:
              "Se editó el ticket:\n- Empresa: Constructora Los Andes SpA → Constructora Nueva SpA\n- Plazo (días hábiles): 5 → 8",
          },
        ]}
      />,
    );

    expect(screen.getByText("Se editó el ticket")).toBeDefined();
    expect(screen.getByText("Empresa")).toBeDefined();
    expect(screen.getByText("Constructora Los Andes SpA")).toBeDefined();
    expect(screen.getByText("Constructora Nueva SpA")).toBeDefined();
    expect(screen.getByText("Plazo (días hábiles)")).toBeDefined();
    expect(screen.getAllByText("Antes")).toHaveLength(2);
    expect(screen.getAllByText("Después")).toHaveLength(2);
    expect(screen.queryByText("→")).toBeNull();
  });

  test("conserva el texto original cuando una edición no se puede separar", () => {
    const texto =
      "Se editó el ticket:\n- Descripción: Primera línea\nsegunda línea → Texto nuevo";
    render(
      <Bitacora
        eventos={[
          {
            ...eventoRespuesta,
            id: 7,
            tipo: "EDICION",
            galeria: undefined,
            texto,
          },
        ]}
      />,
    );

    expect(
      screen.getByText(/Primera línea segunda línea → Texto nuevo/),
    ).toBeDefined();
    expect(screen.queryByText("Se editó el ticket")).toBeNull();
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

  test("destaca la respuesta de subsanación como evidencia", () => {
    const { container } = render(<Bitacora eventos={[eventoRespuesta]} />);

    expect(screen.getByText("Evidencia de subsanación")).toBeDefined();
    expect(
      container.querySelector('[data-evento-id="1"] .tarjeta-evento')?.className,
    ).toContain("border-azul-100");
  });

  test("abre la evidencia al hacer clic cuando hay un revisor", () => {
    const onRevisar = vi.fn();
    render(
      <Bitacora
        eventos={[eventoRespuesta]}
        onRevisarEvidencia={onRevisar}
      />,
    );

    fireEvent.click(
      screen.getByRole("button", {
        name: /revisar evidencia de patricia muñoz/i,
      }),
    );

    expect(screen.getByText("Revisar evidencia")).toBeDefined();
    expect(onRevisar).toHaveBeenCalledWith(eventoRespuesta);
  });

  test("sin revisor la evidencia se marca pero no es interactiva", () => {
    render(<Bitacora eventos={[eventoRespuesta]} />);

    expect(screen.getByText("Evidencia de subsanación")).toBeDefined();
    expect(screen.queryByText("Revisar evidencia")).toBeNull();
    expect(
      screen.queryByRole("button", { name: /revisar evidencia/i }),
    ).toBeNull();
  });

  test("destaca la conformidad otorgada", () => {
    const { container } = render(
      <Bitacora eventos={[eventoConformidad]} />,
    );

    expect(screen.getByText("Conformidad otorgada")).toBeDefined();
    expect(
      container.querySelector('[data-evento-id="20"] .tarjeta-evento')
        ?.className,
    ).toContain("border-verde-100");
  });

  test("ofrece cerrar el ticket desde la última conformidad autorizada", () => {
    render(
      <Bitacora
        eventos={[eventoConformidad]}
        codigo="FIS-2026-0147"
        accionesPermitidas={["CIERRE"]}
        puedeParticipar
      />,
    );

    expect(
      screen.getByRole("button", { name: /cerrar ticket/i }),
    ).toBeDefined();
  });

  test("no ofrece cerrar sin autorización", () => {
    render(
      <Bitacora
        eventos={[eventoConformidad]}
        codigo="FIS-2026-0147"
        accionesPermitidas={[]}
        puedeParticipar
      />,
    );

    expect(
      screen.queryByRole("button", { name: /cerrar ticket/i }),
    ).toBeNull();
  });

  test("ofrece retirar la conformidad y cerrar desde la última conformidad", () => {
    render(
      <Bitacora
        eventos={[eventoConformidad]}
        codigo="FIS-2026-0147"
        accionesPermitidas={["SOLICITUD_SUBSANACION", "CIERRE"]}
        puedeParticipar
      />,
    );

    expect(
      screen.getByRole("button", { name: /solicitar nueva subsanación/i }),
    ).toBeDefined();
    expect(
      screen.getByRole("button", { name: /cerrar ticket/i }),
    ).toBeDefined();
  });

  test("abre el detalle de la conformidad al hacer clic", () => {
    const onRevisar = vi.fn();
    render(
      <Bitacora
        eventos={[eventoConformidad]}
        codigo="FIS-2026-0147"
        accionesPermitidas={["SOLICITUD_SUBSANACION", "CIERRE"]}
        puedeParticipar
        onRevisarConformidad={onRevisar}
      />,
    );

    fireEvent.click(
      screen.getByRole("button", {
        name: /ver conformidad de carolina vega/i,
      }),
    );

    expect(screen.getByText("Ver conformidad")).toBeDefined();
    expect(onRevisar).toHaveBeenCalledWith(eventoConformidad);
  });

  test("solo la conformidad más reciente ofrece cerrar", () => {
    render(
      <Bitacora
        eventos={[
          { ...eventoConformidad, id: 20 },
          { ...eventoConformidad, id: 21 },
        ]}
        codigo="FIS-2026-0147"
        accionesPermitidas={["CIERRE"]}
        puedeParticipar
      />,
    );

    expect(
      screen.getAllByRole("button", { name: /cerrar ticket/i }),
    ).toHaveLength(1);
  });
});
