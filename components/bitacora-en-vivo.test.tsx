import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";

import type { EventoBitacora } from "@/lib/datos";
import type { ActuacionDTO } from "@/lib/tickets";
import { BitacoraEnVivo } from "./bitacora-en-vivo";
import { ProveedorActuaciones, usePuenteActuaciones } from "./puente-actuaciones";

vi.mock("next/image", async () => {
  const { createElement } = await import("react");
  return {
    default: ({ src, alt }: { src: string; alt: string }) =>
      createElement("img", { src, alt }),
  };
});

const { refreshMock } = vi.hoisted(() => ({ refreshMock: vi.fn() }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: refreshMock }),
}));

const fetchMock = vi.fn();
let desplazar: ReturnType<typeof vi.fn>;

beforeEach(() => {
  fetchMock.mockReset();
  refreshMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
  desplazar = vi.fn();
  Object.defineProperty(HTMLElement.prototype, "scrollIntoView", {
    configurable: true,
    writable: true,
    value: desplazar,
  });
});

function evento(id: number, texto: string): EventoBitacora {
  return {
    id,
    tipo: "COMENTARIO",
    autor: "Carolina Vega",
    rol: "Inspector",
    fecha: "16 mar 2026",
    hora: "10:05",
    texto,
  };
}

function actuacion(id: number, texto: string): ActuacionDTO {
  return {
    id,
    tipo: "COMENTARIO",
    autor: {
      id: 3,
      nombre: "Carolina Vega",
      rut: null,
      rol: "MUNICIPAL",
      cargo: "INSPECTOR",
      empresa: null,
    },
    texto,
    estado_desde: "",
    estado_hasta: "",
    fecha_creacion: "2026-03-16T10:05:00Z",
    fotos: [],
  };
}

function respuestaJson(cuerpo: unknown): Response {
  return { status: 200, ok: true, json: async () => cuerpo } as Response;
}

function renderEnVivo(eventosIniciales: EventoBitacora[]) {
  return render(
    <BitacoraEnVivo
      codigo="FIS-2026-0147"
      eventosIniciales={eventosIniciales}
      rol="municipal"
      estado="ABIERTO"
      nombre="Carolina Vega"
    />,
  );
}

/* Simula al panel de acciones del ticket: notifica al puente como si el
 * usuario hubiera confirmado una acción. */
function Panel({
  evento: nuevo,
  sinDesplazar = false,
}: {
  evento: EventoBitacora;
  sinDesplazar?: boolean;
}) {
  const puente = usePuenteActuaciones();
  return (
    <button
      onClick={() =>
        puente?.notificar(
          nuevo,
          sinDesplazar ? { desplazar: false } : undefined,
        )
      }
    >
      {sinDesplazar ? "notificar sin scroll" : "notificar con scroll"}
    </button>
  );
}

function renderConPanel(eventoNuevo: EventoBitacora, sinDesplazar = false) {
  return render(
    <ProveedorActuaciones>
      <BitacoraEnVivo
        codigo="FIS-2026-0147"
        eventosIniciales={[evento(1, "Nota inicial.")]}
        rol="municipal"
        estado="ABIERTO"
        nombre="Carolina Vega"
      />
      <Panel evento={eventoNuevo} sinDesplazar={sinDesplazar} />
    </ProveedorActuaciones>,
  );
}

describe("BitacoraEnVivo", () => {
  test("muestra la bitácora inicial sin animación", () => {
    const { container } = renderEnVivo([evento(1, "Nota inicial.")]);

    expect(screen.getByText("Nota inicial.")).toBeDefined();
    expect(
      container.querySelector('[data-evento-id="1"]')?.className,
    ).not.toContain("evento-entrada");
    expect(desplazar).not.toHaveBeenCalled();
  });

  test("agrega con animación los mensajes nuevos que llegan por sondeo", async () => {
    vi.useFakeTimers();
    try {
      const { container } = renderEnVivo([evento(1, "Nota inicial.")]);
      fetchMock.mockResolvedValue(
        respuestaJson({
          actuaciones: [evento(1, "Nota inicial."), evento(2, "Llegó sola.")],
        }),
      );

      await act(async () => {
        await vi.advanceTimersByTimeAsync(5_000);
      });

      expect(fetchMock).toHaveBeenCalledWith(
        "/api/tickets/FIS-2026-0147/actuaciones",
      );
      expect(screen.getByText("Llegó sola.")).toBeDefined();
      expect(
        container.querySelector('[data-evento-id="2"]')?.className,
      ).toContain("evento-entrada");
      expect(
        container.querySelector('[data-evento-id="1"]')?.className,
      ).not.toContain("evento-entrada");
    } finally {
      vi.useRealTimers();
    }
  });

  test("no duplica los eventos que ya estaban en pantalla", async () => {
    vi.useFakeTimers();
    try {
      renderEnVivo([evento(1, "Nota inicial.")]);
      fetchMock.mockResolvedValue(
        respuestaJson({ actuaciones: [evento(1, "Nota inicial.")] }),
      );

      await act(async () => {
        await vi.advanceTimersByTimeAsync(5_000);
      });

      expect(screen.getAllByText("Nota inicial.")).toHaveLength(1);
    } finally {
      vi.useRealTimers();
    }
  });

  test("ignora los errores de sondeo", async () => {
    vi.useFakeTimers();
    try {
      renderEnVivo([evento(1, "Nota inicial.")]);
      fetchMock.mockRejectedValue(new Error("sin red"));

      await act(async () => {
        await vi.advanceTimersByTimeAsync(5_000);
      });

      expect(screen.getByText("Nota inicial.")).toBeDefined();
    } finally {
      vi.useRealTimers();
    }
  });

  test("refresca la página cuando cambia el estado del ticket", async () => {
    vi.useFakeTimers();
    try {
      renderEnVivo([evento(1, "Nota inicial.")]);
      fetchMock.mockResolvedValue(
        respuestaJson({
          actuaciones: [evento(1, "Nota inicial.")],
          estado: "CERRADO",
        }),
      );

      await act(async () => {
        await vi.advanceTimersByTimeAsync(5_000);
      });
      expect(refreshMock).toHaveBeenCalledTimes(1);

      // Un nuevo sondeo con el mismo estado no vuelve a refrescar.
      await act(async () => {
        await vi.advanceTimersByTimeAsync(5_000);
      });
      expect(refreshMock).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
  });

  test("no refresca cuando el estado sondeado coincide con el de la página", async () => {
    vi.useFakeTimers();
    try {
      renderEnVivo([evento(1, "Nota inicial.")]);
      fetchMock.mockResolvedValue(
        respuestaJson({
          actuaciones: [evento(1, "Nota inicial.")],
          estado: "ABIERTO",
        }),
      );

      await act(async () => {
        await vi.advanceTimersByTimeAsync(5_000);
      });
      expect(refreshMock).not.toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });

  test("desplaza solo con el primer mensaje que llega", async () => {
    vi.useFakeTimers();
    try {
      renderEnVivo([evento(1, "Nota inicial.")]);
      fetchMock.mockResolvedValueOnce(
        respuestaJson({
          actuaciones: [evento(1, "Nota inicial."), evento(2, "Primera.")],
        }),
      );

      await act(async () => {
        await vi.advanceTimersByTimeAsync(5_000);
      });
      expect(desplazar).toHaveBeenCalledTimes(1);
      expect(
        (desplazar.mock.instances[0] as unknown as HTMLElement).dataset
          .eventoId,
      ).toBe("2");

      fetchMock.mockResolvedValue(
        respuestaJson({
          actuaciones: [
            evento(1, "Nota inicial."),
            evento(2, "Primera."),
            evento(3, "Segunda."),
          ],
        }),
      );
      await act(async () => {
        await vi.advanceTimersByTimeAsync(5_000);
      });

      expect(screen.getByText("Segunda.")).toBeDefined();
      expect(desplazar).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
  });

  test("no consulta con la pestaña oculta y consulta al volver a ella", async () => {
    vi.useFakeTimers();
    const visibilidad = vi.spyOn(document, "visibilityState", "get");
    visibilidad.mockReturnValue("hidden");
    try {
      renderEnVivo([evento(1, "Nota inicial.")]);

      await act(async () => {
        await vi.advanceTimersByTimeAsync(5_000);
      });
      expect(fetchMock).not.toHaveBeenCalled();

      fetchMock.mockResolvedValue(respuestaJson({ actuaciones: [] }));
      visibilidad.mockReturnValue("visible");
      await act(async () => {
        document.dispatchEvent(new Event("visibilitychange"));
      });

      expect(fetchMock).toHaveBeenCalledWith(
        "/api/tickets/FIS-2026-0147/actuaciones",
      );
    } finally {
      visibilidad.mockRestore();
      vi.useRealTimers();
    }
  });

  test("resalta durante 2 segundos el mensaje al que desplaza", async () => {
    vi.useFakeTimers();
    try {
      const { container } = renderEnVivo([evento(1, "Nota inicial.")]);
      fetchMock.mockResolvedValue(
        respuestaJson({
          actuaciones: [evento(1, "Nota inicial."), evento(2, "Primera.")],
        }),
      );

      await act(async () => {
        await vi.advanceTimersByTimeAsync(5_000);
      });

      expect(
        container.querySelector('[data-evento-id="2"]')?.className,
      ).toContain("evento-destacado");

      await act(async () => {
        await vi.advanceTimersByTimeAsync(2_000);
      });

      expect(
        container.querySelector('[data-evento-id="2"]')?.className,
      ).not.toContain("evento-destacado");
    } finally {
      vi.useRealTimers();
    }
  });

  test("resalta cada mensaje que llega por sondeo aunque no desplace", async () => {
    vi.useFakeTimers();
    try {
      const { container } = renderEnVivo([evento(1, "Nota inicial.")]);
      fetchMock.mockResolvedValueOnce(
        respuestaJson({
          actuaciones: [evento(1, "Nota inicial."), evento(2, "Primera.")],
        }),
      );

      await act(async () => {
        await vi.advanceTimersByTimeAsync(5_000);
      });
      expect(desplazar).toHaveBeenCalledTimes(1);

      fetchMock.mockResolvedValue(
        respuestaJson({
          actuaciones: [
            evento(1, "Nota inicial."),
            evento(2, "Primera."),
            evento(3, "Segunda."),
          ],
        }),
      );
      await act(async () => {
        await vi.advanceTimersByTimeAsync(5_000);
      });

      expect(
        container.querySelector('[data-evento-id="3"]')?.className,
      ).toContain("evento-destacado");
    } finally {
      vi.useRealTimers();
    }
  });

  test("al registrar un mensaje propio aparece animado y desplaza", async () => {
    fetchMock.mockImplementation(
      async (_url: string, init?: RequestInit) =>
        init?.method === "POST"
          ? ({
              status: 201,
              ok: true,
              json: async () => actuacion(21, "Mensaje propio."),
            } as Response)
          : respuestaJson({ actuaciones: [evento(1, "Nota inicial.")] }),
    );

    const { container } = renderEnVivo([evento(1, "Nota inicial.")]);
    fireEvent.change(screen.getByPlaceholderText(/registrar/i), {
      target: { value: "Mensaje propio." },
    });
    fireEvent.click(
      screen.getByRole("button", { name: /registrar en bitácora/i }),
    );

    await waitFor(() => expect(screen.getByText("Mensaje propio.")).toBeDefined());
    await waitFor(() => expect(desplazar).toHaveBeenCalledTimes(1));
    expect(
      container.querySelector('[data-evento-id="21"]')?.className,
    ).toContain("evento-entrada");
    expect(
      container.querySelector('[data-evento-id="21"]')?.className,
    ).toContain("evento-destacado");
    expect(
      (desplazar.mock.instances[0] as unknown as HTMLElement).dataset.eventoId,
    ).toBe("21");
  });

  test("refresca al registrar una respuesta para ocultar la opción de responder", async () => {
    fetchMock.mockImplementation(async (_url: string, init?: RequestInit) =>
      init?.method === "POST"
        ? ({
            status: 201,
            ok: true,
            json: async () => ({
              ...actuacion(22, "Respuesta enviada."),
              tipo: "RESPUESTA",
            }),
          } as Response)
        : respuestaJson({ actuaciones: [evento(1, "Nota inicial.")] }),
    );

    render(
      <BitacoraEnVivo
        codigo="FIS-2026-0147"
        eventosIniciales={[evento(1, "Nota inicial.")]}
        rol="empresa"
        estado="ABIERTO"
        nombre="Patricia Muñoz"
      />,
    );
    fireEvent.change(screen.getByPlaceholderText(/registrar/i), {
      target: { value: "Respuesta enviada." },
    });
    fireEvent.click(
      screen.getByLabelText(/Registrar como respuesta de subsanación/i),
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Enviar respuesta de subsanación" }),
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Sí, enviar respuesta" }),
    );

    await waitFor(() => expect(refreshMock).toHaveBeenCalledTimes(1));
  });

  test("desplaza suave aunque se prefiera movimiento reducido", async () => {
    vi.useFakeTimers();
    const medias = window.matchMedia;
    vi.stubGlobal(
      "matchMedia",
      vi.fn().mockReturnValue({ matches: true }),
    );
    try {
      renderEnVivo([evento(1, "Nota inicial.")]);
      fetchMock.mockResolvedValue(
        respuestaJson({
          actuaciones: [evento(1, "Nota inicial."), evento(2, "Primera.")],
        }),
      );

      await act(async () => {
        await vi.advanceTimersByTimeAsync(5_000);
      });

      expect(desplazar).toHaveBeenCalledWith({
        behavior: "smooth",
        block: "center",
      });
    } finally {
      vi.stubGlobal("matchMedia", medias);
      vi.useRealTimers();
    }
  });

  test("el supervisor abre la evidencia en modo solo lectura", () => {
    const respuesta: EventoBitacora = {
      id: 4,
      tipo: "RESPUESTA",
      autor: "Patricia Muñoz",
      rol: "Supervisor · Constructora Los Andes SpA",
      fecha: "16 mar 2026",
      hora: "10:05",
      texto: "Trabajos ejecutados.",
    };
    render(
      <BitacoraEnVivo
        codigo="FIS-2026-0147"
        eventosIniciales={[respuesta]}
        rol="empresa"
        estado="RESPONDIDO"
        nombre="Patricia Muñoz"
        puedeParticipar
      />,
    );

    fireEvent.click(
      screen.getByRole("button", {
        name: /revisar evidencia de patricia muñoz/i,
      }),
    );

    expect(
      screen.getByRole("button", { name: /cerrar evidencia/i }),
    ).toBeDefined();
    expect(screen.queryByText("Resolver subsanación")).toBeNull();
  });

  test("el evento del panel aparece animado y resaltado sin desplazar", () => {
    const { container } = renderConPanel(evento(9, "Desde el panel."), true);

    fireEvent.click(screen.getByRole("button", { name: /sin scroll/i }));

    expect(screen.getByText("Desde el panel.")).toBeDefined();
    expect(desplazar).not.toHaveBeenCalled();
    const nodo = container.querySelector('[data-evento-id="9"]');
    expect(nodo?.className).toContain("evento-entrada");
    expect(nodo?.className).toContain("evento-destacado");
  });

  test("el evento del panel desplaza cuando corresponde por defecto", () => {
    const { container } = renderConPanel(evento(9, "Desde el panel."));

    fireEvent.click(screen.getByRole("button", { name: /con scroll/i }));

    expect(desplazar).toHaveBeenCalledTimes(1);
    expect(
      (desplazar.mock.instances[0] as unknown as HTMLElement).dataset.eventoId,
    ).toBe("9");
    expect(
      container.querySelector('[data-evento-id="9"]')?.className,
    ).toContain("evento-destacado");
  });

  test("abre el detalle de la conformidad con las acciones disponibles", () => {
    const conformidad: EventoBitacora = {
      id: 30,
      tipo: "CONFORMIDAD",
      autor: "Carolina Vega",
      rol: "Usuario municipal",
      fecha: "17 mar 2026",
      hora: "09:20",
      texto: "Verificado en terreno.",
      estadoDesde: "RESPONDIDO",
      estadoHasta: "SUBSANADO_CONFORME",
    };
    render(
      <BitacoraEnVivo
        codigo="FIS-2026-0147"
        eventosIniciales={[conformidad]}
        rol="municipal"
        estado="SUBSANADO_CONFORME"
        nombre="Carolina Vega"
        accionesPermitidas={["SOLICITUD_SUBSANACION", "CIERRE"]}
        puedeParticipar
      />,
    );

    expect(
      screen.getByRole("button", { name: /solicitar nueva subsanación/i }),
    ).toBeDefined();

    fireEvent.click(
      screen.getByRole("button", {
        name: /ver conformidad de carolina vega/i,
      }),
    );

    expect(screen.getByText("Resolver conformidad")).toBeDefined();
    expect(
      screen.getAllByRole("button", { name: /solicitar nueva subsanación/i }),
    ).toHaveLength(2);
    expect(
      screen.getAllByRole("button", { name: /cerrar ticket/i }),
    ).toHaveLength(2);
  });
});
