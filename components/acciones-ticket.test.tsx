import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { act, useEffect } from "react";
import { beforeEach, describe, expect, test, vi } from "vitest";

import type { EventoBitacora } from "@/lib/datos";
import type { ActuacionDTO } from "@/lib/tickets";
import { AccionesTicket } from "./acciones-ticket";
import {
  ProveedorActuaciones,
  usePuenteActuaciones,
  type OpcionesRegistro,
} from "./puente-actuaciones";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));

const fetchMock = vi.fn();
beforeEach(() => {
  refresh.mockReset();
  vi.stubGlobal("fetch", fetchMock);
  fetchMock.mockReset();
});

function actuacion(id: number): ActuacionDTO {
  return {
    id,
    tipo: "CONFORMIDAD",
    autor: {
      id: 3,
      nombre: "Carolina Vega",
      rut: null,
      rol: "MUNICIPAL",
      cargo: "INSPECTOR",
      empresa: null,
    },
    texto: "Verificado en terreno.",
    estado_desde: "RESPONDIDO",
    estado_hasta: "SUBSANADO_CONFORME",
    fecha_creacion: "2026-03-16T10:05:00Z",
    fotos: [],
  };
}

/* Receptor de prueba: se suscribe al puente igual que lo hace la bitácora. */
function Receptor({
  onEvento,
}: {
  onEvento: (evento: EventoBitacora, opciones?: OpcionesRegistro) => void;
}) {
  const puente = usePuenteActuaciones();
  useEffect(() => puente?.suscribir(onEvento), [puente, onEvento]);
  return null;
}

describe("AccionesTicket", () => {
  test("solo muestra las acciones autorizadas por el backend", () => {
    render(<AccionesTicket codigo="FIS-2026-0147" accionesPermitidas={[]} puedeParticipar />);
    expect(screen.queryByRole("button", { name: /reabrir ticket|cerrar ticket|dar conformidad/i })).toBeNull();
  });
  test("en RESPONDIDO ofrece conformidad y solicitud de subsanación", () => {
    render(
      <AccionesTicket
        codigo="FIS-2026-0147"
        accionesPermitidas={["SOLICITUD_SUBSANACION", "CONFORMIDAD"]}
        puedeParticipar
      />,
    );

    expect(
      screen.getByRole("button", { name: /dar conformidad/i }),
    ).toBeDefined();
    expect(
      screen.getByRole("button", { name: /solicitar nueva subsanación/i }),
    ).toBeDefined();
  });

  test("dar conformidad es la acción primaria", () => {
    render(
      <AccionesTicket
        codigo="FIS-2026-0147"
        accionesPermitidas={["SOLICITUD_SUBSANACION", "CONFORMIDAD"]}
        puedeParticipar
      />,
    );

    expect(
      screen.getByRole("button", { name: /dar conformidad/i }).className,
    ).toContain("bg-verde-600");
    expect(
      screen.getByRole("button", { name: /solicitar nueva subsanación/i })
        .className,
    ).toContain("bg-surface");
  });

  test("cerrar y reabrir se destacan en verde", () => {
    const { unmount } = render(
      <AccionesTicket
        codigo="FIS-2026-0147"
        accionesPermitidas={["CIERRE"]}
        puedeParticipar
      />,
    );
    expect(
      screen.getByRole("button", { name: /cerrar ticket/i }).className,
    ).toContain("bg-verde-600");
    unmount();

    render(
      <AccionesTicket
        codigo="FIS-2026-0147"
        accionesPermitidas={["REAPERTURA"]}
        puedeParticipar
      />,
    );
    expect(
      screen.getByRole("button", { name: /reabrir ticket/i }).className,
    ).toContain("bg-verde-600");
  });

  test("la única acción disponible se destaca en verde", () => {
    render(
      <AccionesTicket
        codigo="FIS-2026-0147"
        accionesPermitidas={["SOLICITUD_SUBSANACION"]}
        puedeParticipar
      />,
    );
    expect(
      screen.getByRole("button", { name: /solicitar nueva subsanación/i })
        .className,
    ).toContain("bg-verde-600");
  });

  test("en CERRADO solo reabrir", () => {
    render(
      <AccionesTicket codigo="FIS-2026-0147" accionesPermitidas={["REAPERTURA"]} puedeParticipar />,
    );

    expect(
      screen.getByRole("button", { name: /reabrir ticket/i }),
    ).toBeDefined();
    expect(screen.queryByRole("button", { name: /cerrar ticket/i })).toBeNull();
  });

  test("sin facultad no ve acciones de participación", () => {
    render(
      <AccionesTicket
        codigo="FIS-2026-0147"
        accionesPermitidas={["SOLICITUD_SUBSANACION", "CONFORMIDAD"]}
        puedeParticipar={false}
      />,
    );

    expect(
      screen.queryByRole("button", { name: /solicitar nueva subsanación/i }),
    ).toBeNull();
    expect(
      screen.queryByRole("button", { name: /dar conformidad/i }),
    ).toBeNull();
  });

  test("sin facultad no ve cerrar ni reabrir", () => {
    const { unmount } = render(
      <AccionesTicket
        codigo="FIS-2026-0147"
        accionesPermitidas={["CIERRE"]}
        puedeParticipar={false}
      />,
    );
    expect(screen.queryByRole("button", { name: /cerrar ticket/i })).toBeNull();
    unmount();

    render(
      <AccionesTicket
        codigo="FIS-2026-0147"
        accionesPermitidas={["REAPERTURA"]}
        puedeParticipar={false}
      />,
    );
    expect(
      screen.queryByRole("button", { name: /reabrir ticket/i }),
    ).toBeNull();
  });

  test("confirmar conformidad envía el tipo correcto", async () => {
    fetchMock.mockResolvedValue({ status: 201, ok: true, json: async () => ({}) });
    render(
      <AccionesTicket
        codigo="FIS-2026-0147"
        accionesPermitidas={["SOLICITUD_SUBSANACION", "CONFORMIDAD"]}
        puedeParticipar
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /dar conformidad/i }));
    fireEvent.change(screen.getByRole("textbox"), {
      target: { value: "Verificado en terreno." },
    });
    fireEvent.click(screen.getByRole("button", { name: /confirmar/i }));

    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    expect((fetchMock.mock.calls[0][1].body as FormData).get("tipo")).toBe(
      "CONFORMIDAD",
    );
    await waitFor(() => expect(refresh).toHaveBeenCalled());
  });

  test("permite adjuntar fotografías a una actuación de estado", async () => {
    fetchMock.mockResolvedValue({ status: 201, ok: true, json: async () => ({}) });
    render(
      <AccionesTicket
        codigo="FIS-2026-0147"
        accionesPermitidas={["SOLICITUD_SUBSANACION", "CONFORMIDAD"]}
        puedeParticipar
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /dar conformidad/i }));
    fireEvent.change(screen.getByRole("textbox"), {
      target: { value: "Verificado con evidencia." },
    });
    fireEvent.change(screen.getByLabelText("Adjuntar fotografías"), {
      target: {
        files: [new File(["foto"], "evidencia.jpg", { type: "image/jpeg" })],
      },
    });

    expect(
      await screen.findByRole("img", { name: "evidencia.jpg" }),
    ).toBeDefined();

    fireEvent.click(screen.getByRole("button", { name: /confirmar/i }));

    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    const cuerpo = fetchMock.mock.calls[0][1].body as FormData;
    expect(cuerpo.get("tipo")).toBe("CONFORMIDAD");
    expect((cuerpo.getAll("fotos")[0] as File).name).toBe("evidencia.jpg");
  });

  test("pregunta si cerrar el ticket y permite dejarlo para después", async () => {
    vi.useFakeTimers();
    try {
      fetchMock.mockResolvedValue({
        status: 201,
        ok: true,
        json: async () => actuacion(7),
      });
      render(
        <AccionesTicket
          codigo="FIS-2026-0147"
          accionesPermitidas={["SOLICITUD_SUBSANACION", "CONFORMIDAD"]}
          puedeParticipar
        />,
      );

      fireEvent.click(screen.getByRole("button", { name: /dar conformidad/i }));
      fireEvent.change(screen.getByRole("textbox"), {
        target: { value: "Verificado en terreno." },
      });
      fireEvent.click(screen.getByRole("button", { name: /confirmar/i }));

      await act(async () => {
        await vi.advanceTimersByTimeAsync(0);
      });

      expect(screen.getByText("Conformidad registrada")).toBeDefined();
      expect(
        screen.getByText("¿Quieres cerrar el ticket ahora?"),
      ).toBeDefined();
      expect(screen.queryByRole("textbox")).toBeNull();

      fireEvent.click(screen.getByRole("button", { name: /ahora no/i }));
      await act(async () => {
        await vi.advanceTimersByTimeAsync(800);
      });

      expect(screen.queryByText("Conformidad registrada")).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  test("cierra el ticket de inmediato tras la conformidad", async () => {
    vi.useFakeTimers();
    try {
      fetchMock
        .mockResolvedValueOnce({
          status: 201,
          ok: true,
          json: async () => actuacion(7),
        })
        .mockResolvedValueOnce({
          status: 201,
          ok: true,
          json: async () => ({ ...actuacion(8), tipo: "CIERRE" }),
        });
      render(
        <AccionesTicket
          codigo="FIS-2026-0147"
          accionesPermitidas={["SOLICITUD_SUBSANACION", "CONFORMIDAD"]}
          puedeParticipar
        />,
      );

      fireEvent.click(screen.getByRole("button", { name: /dar conformidad/i }));
      fireEvent.change(screen.getByRole("textbox"), {
        target: { value: "Verificado en terreno." },
      });
      fireEvent.click(screen.getByRole("button", { name: /confirmar/i }));

      await act(async () => {
        await vi.advanceTimersByTimeAsync(0);
      });
      fireEvent.click(
        screen.getByRole("button", { name: /cerrar ticket ahora/i }),
      );

      await act(async () => {
        await vi.advanceTimersByTimeAsync(0);
      });

      expect((fetchMock.mock.calls[1][1].body as FormData).get("tipo")).toBe(
        "CIERRE",
      );
      expect(screen.getByText("Ticket cerrado")).toBeDefined();
      expect(refresh).toHaveBeenCalledTimes(2);

      await act(async () => {
        await vi.advanceTimersByTimeAsync(3_000);
      });
      expect(screen.queryByText("Ticket cerrado")).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  test("entrega el evento creado a la bitácora sin desplazar la vista", async () => {
    const receptor = vi.fn();
    fetchMock.mockResolvedValue({
      status: 201,
      ok: true,
      json: async () => actuacion(7),
    });

    render(
      <ProveedorActuaciones>
        <Receptor onEvento={receptor} />
        <AccionesTicket
          codigo="FIS-2026-0147"
          accionesPermitidas={["SOLICITUD_SUBSANACION", "CONFORMIDAD"]}
          puedeParticipar
        />
      </ProveedorActuaciones>,
    );

    fireEvent.click(screen.getByRole("button", { name: /dar conformidad/i }));
    fireEvent.change(screen.getByRole("textbox"), {
      target: { value: "Verificado en terreno." },
    });
    fireEvent.click(screen.getByRole("button", { name: /confirmar/i }));

    await waitFor(() => expect(receptor).toHaveBeenCalled());
    expect(receptor.mock.calls[0][0]).toMatchObject({ id: 7 });
    expect(receptor.mock.calls[0][1]).toEqual({ desplazar: false });
  });

  test("mantiene la confirmación cuando el nuevo estado no tiene acciones", async () => {
    fetchMock.mockResolvedValue({
      status: 201,
      ok: true,
      json: async () => actuacion(9),
    });
    const { rerender } = render(
      <AccionesTicket codigo="FIS-2026-0147" accionesPermitidas={["REAPERTURA"]} puedeParticipar />,
    );

    fireEvent.click(screen.getByRole("button", { name: /reabrir ticket/i }));
    fireEvent.click(screen.getByRole("button", { name: /confirmar/i }));

    await waitFor(() =>
      expect(screen.getByText("Ticket reabierto")).toBeDefined(),
    );

    // El refresco puede devolver una lista vacía de acciones autorizadas.
    rerender(
      <AccionesTicket codigo="FIS-2026-0147" accionesPermitidas={[]} puedeParticipar />,
    );

    expect(screen.getByText("Ticket reabierto")).toBeDefined();
  });

  test("avisa cuándo hay un formulario abierto", async () => {
    vi.useFakeTimers();
    try {
      const onPanelAbierto = vi.fn();
      render(
        <AccionesTicket
          codigo="FIS-2026-0147"
          accionesPermitidas={["CONFORMIDAD"]}
          puedeParticipar
          onPanelAbierto={onPanelAbierto}
        />,
      );

      fireEvent.click(
        screen.getByRole("button", { name: /dar conformidad/i }),
      );
      expect(onPanelAbierto).toHaveBeenLastCalledWith(true);

      fireEvent.click(screen.getByRole("button", { name: /cancelar/i }));
      await act(async () => {
        await vi.advanceTimersByTimeAsync(800);
      });

      expect(onPanelAbierto).toHaveBeenLastCalledWith(false);
    } finally {
      vi.useRealTimers();
    }
  });

  test("avisa cuando la acción terminó con éxito", async () => {
    vi.useFakeTimers();
    try {
      fetchMock.mockResolvedValue({
        status: 201,
        ok: true,
        json: async () => actuacion(7),
      });
      const onAccionCompletada = vi.fn();
      render(
        <AccionesTicket
          codigo="FIS-2026-0147"
          accionesPermitidas={["CONFORMIDAD"]}
          puedeParticipar
          onAccionCompletada={onAccionCompletada}
        />,
      );

      fireEvent.click(
        screen.getByRole("button", { name: /dar conformidad/i }),
      );
      fireEvent.change(screen.getByRole("textbox"), {
        target: { value: "Verificado." },
      });
      fireEvent.click(screen.getByRole("button", { name: /confirmar/i }));

      await act(async () => {
        await vi.advanceTimersByTimeAsync(0);
      });
      expect(screen.getByText("Conformidad registrada")).toBeDefined();
      expect(onAccionCompletada).not.toHaveBeenCalled();

      fireEvent.click(screen.getByRole("button", { name: /ahora no/i }));
      await act(async () => {
        await vi.advanceTimersByTimeAsync(3_100);
      });
      expect(onAccionCompletada).toHaveBeenCalledWith("CONFORMIDAD");
    } finally {
      vi.useRealTimers();
    }
  });

  test("no avisa una acción cancelada", async () => {
    vi.useFakeTimers();
    try {
      const onAccionCompletada = vi.fn();
      render(
        <AccionesTicket
          codigo="FIS-2026-0147"
          accionesPermitidas={["CONFORMIDAD"]}
          puedeParticipar
          onAccionCompletada={onAccionCompletada}
        />,
      );

      fireEvent.click(
        screen.getByRole("button", { name: /dar conformidad/i }),
      );
      fireEvent.click(screen.getByRole("button", { name: /cancelar/i }));
      await act(async () => {
        await vi.advanceTimersByTimeAsync(800);
      });

      expect(onAccionCompletada).not.toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });

  test("mantiene la confirmación durante la animación de cierre", async () => {
    vi.useFakeTimers();
    try {
      fetchMock
        .mockResolvedValueOnce({
          status: 201,
          ok: true,
          json: async () => actuacion(7),
        })
        .mockResolvedValueOnce({
          status: 201,
          ok: true,
          json: async () => ({ ...actuacion(8), tipo: "CIERRE" }),
        });
      render(
        <AccionesTicket
          codigo="FIS-2026-0147"
          accionesPermitidas={["SOLICITUD_SUBSANACION", "CONFORMIDAD"]}
          puedeParticipar
        />,
      );

      fireEvent.click(screen.getByRole("button", { name: /dar conformidad/i }));
      fireEvent.change(screen.getByRole("textbox"), {
        target: { value: "Verificado." },
      });
      fireEvent.click(screen.getByRole("button", { name: /confirmar/i }));

      await act(async () => {
        await vi.advanceTimersByTimeAsync(0);
      });
      fireEvent.click(
        screen.getByRole("button", { name: /cerrar ticket ahora/i }),
      );
      await act(async () => {
        await vi.advanceTimersByTimeAsync(0);
      });
      expect(screen.getByText("Ticket cerrado")).toBeDefined();

      // A los 2,2 s arranca la salida: debe seguir viéndose la confirmación,
      // no el formulario anterior.
      await act(async () => {
        await vi.advanceTimersByTimeAsync(2_300);
      });
      expect(screen.getByText("Ticket cerrado")).toBeDefined();
      expect(screen.queryByRole("textbox")).toBeNull();

      await act(async () => {
        await vi.advanceTimersByTimeAsync(800);
      });
      expect(screen.queryByText("Ticket cerrado")).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  test("cierra por el respaldo aunque no llegue el evento de animación", async () => {
    vi.useFakeTimers();
    try {
      fetchMock.mockResolvedValue({
        status: 201,
        ok: true,
        json: async () => actuacion(7),
      });
      render(
        <AccionesTicket
          codigo="FIS-2026-0147"
          accionesPermitidas={["SOLICITUD_SUBSANACION", "CONFORMIDAD"]}
          puedeParticipar
        />,
      );

      fireEvent.click(screen.getByRole("button", { name: /dar conformidad/i }));
      fireEvent.change(screen.getByRole("textbox"), {
        target: { value: "Verificado." },
      });
      fireEvent.click(screen.getByRole("button", { name: /confirmar/i }));

      await act(async () => {
        await vi.advanceTimersByTimeAsync(0);
      });
      expect(screen.getByText("Conformidad registrada")).toBeDefined();

      fireEvent.click(screen.getByRole("button", { name: /ahora no/i }));
      // En un navegador el modal cierra al terminar la animación; aquí, sin
      // animaciones reales, lo cierra el temporizador de respaldo.
      await act(async () => {
        await vi.advanceTimersByTimeAsync(800);
      });

      expect(screen.queryByText("Conformidad registrada")).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  test("marca la fotografía rechazada en el modal", async () => {
    fetchMock.mockResolvedValue({
      status: 400,
      ok: false,
      json: async () => ({ fotos: { "0": ["Adjunte una imagen válida."] } }),
    });
    render(
      <AccionesTicket
        codigo="FIS-2026-0147"
        accionesPermitidas={["SOLICITUD_SUBSANACION", "CONFORMIDAD"]}
        puedeParticipar
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /dar conformidad/i }));
    fireEvent.change(screen.getByRole("textbox"), {
      target: { value: "Verificado con evidencia." },
    });
    fireEvent.change(screen.getByLabelText("Adjuntar fotografías"), {
      target: {
        files: [new File(["foto"], "foto-danada.jpg", { type: "image/jpeg" })],
      },
    });
    await screen.findByRole("img", { name: "foto-danada.jpg" });
    fireEvent.click(screen.getByRole("button", { name: /confirmar/i }));

    const mensaje = await screen.findByText(/Adjunte una imagen válida/);
    expect(mensaje.textContent).toContain("foto-danada.jpg");
    expect(
      screen
        .getByRole("img", { name: "foto-danada.jpg" })
        .parentElement?.getAttribute("aria-invalid"),
    ).toBe("true");
  });

  test("un error interno muestra la referencia en el modal", async () => {
    fetchMock.mockResolvedValue({
      status: 500,
      ok: false,
      json: async () => ({ error: "error-interno", referencia: "a1b2c3d4" }),
    });
    render(
      <AccionesTicket
        codigo="FIS-2026-0147"
        accionesPermitidas={["SOLICITUD_SUBSANACION", "CONFORMIDAD"]}
        puedeParticipar
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /dar conformidad/i }));
    fireEvent.change(screen.getByRole("textbox"), {
      target: { value: "Verificado en terreno." },
    });
    fireEvent.click(screen.getByRole("button", { name: /confirmar/i }));

    expect((await screen.findByRole("alert")).textContent).toContain(
      "Referencia: a1b2c3d4.",
    );
  });

  test("Escape cierra el modal con su animación de salida", async () => {
    vi.useFakeTimers();
    try {
      render(
        <AccionesTicket
          codigo="FIS-2026-0147"
          accionesPermitidas={["SOLICITUD_SUBSANACION", "CONFORMIDAD"]}
          puedeParticipar
        />,
      );

      fireEvent.click(screen.getByRole("button", { name: /dar conformidad/i }));
      fireEvent(
        screen.getByRole("dialog", { name: "Dar conformidad" }),
        new Event("cancel", { cancelable: true, bubbles: true }),
      );

      // Sigue montado durante la animación; se desmonta al terminar el respaldo.
      expect(screen.getByRole("dialog")).toBeDefined();
      await act(async () => {
        await vi.advanceTimersByTimeAsync(800);
      });
      expect(screen.queryByRole("dialog")).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  test("no cierra mientras envía", async () => {
    vi.useFakeTimers();
    try {
      // Envío que nunca responde: el modal queda en estado "enviando".
      fetchMock.mockReturnValue(new Promise(() => {}));
      render(
        <AccionesTicket
          codigo="FIS-2026-0147"
          accionesPermitidas={["SOLICITUD_SUBSANACION", "CONFORMIDAD"]}
          puedeParticipar
        />,
      );

      fireEvent.click(screen.getByRole("button", { name: /dar conformidad/i }));
      fireEvent.change(screen.getByRole("textbox"), {
        target: { value: "Verificado." },
      });
      fireEvent.click(screen.getByRole("button", { name: /confirmar/i }));

      fireEvent(
        screen.getByRole("dialog"),
        new Event("cancel", { cancelable: true, bubbles: true }),
      );
      await act(async () => {
        await vi.advanceTimersByTimeAsync(800);
      });

      expect(screen.getByRole("dialog")).toBeDefined();
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("AccionesTicket postergación", () => {
  test("un ticket vencido exige indicar el nuevo plazo antes de enviar", async () => {
    render(
      <AccionesTicket
        codigo="FIS-2026-0147"
        accionesPermitidas={["SOLICITUD_SUBSANACION"]}
        puedeParticipar
        vencido
        diasMaximosPostergacion={10}
        fechaVencimiento="10-11-2026"
      />,
    );

    fireEvent.click(
      screen.getByRole("button", { name: /solicitar nueva subsanación/i }),
    );
    fireEvent.change(screen.getByLabelText("Comentario"), {
      target: { value: "Falta reponer la señalética." },
    });
    fireEvent.click(screen.getByRole("button", { name: /confirmar/i }));

    expect(
      await screen.findByText(
        "Indica un plazo entre 1 y 10 días hábiles.",
      ),
    ).toBeDefined();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test("envía los días del nuevo plazo cuando el ticket está vencido", async () => {
    fetchMock.mockResolvedValue({ status: 201, ok: true, json: async () => ({}) });
    render(
      <AccionesTicket
        codigo="FIS-2026-0147"
        accionesPermitidas={["SOLICITUD_SUBSANACION"]}
        puedeParticipar
        vencido
        diasMaximosPostergacion={10}
        fechaVencimiento="10-11-2026"
      />,
    );

    fireEvent.click(
      screen.getByRole("button", { name: /solicitar nueva subsanación/i }),
    );
    fireEvent.change(screen.getByLabelText("Comentario"), {
      target: { value: "Falta reponer la señalética." },
    });
    fireEvent.change(screen.getByLabelText(/días hábiles/i), {
      target: { value: "3" },
    });
    fireEvent.click(screen.getByRole("button", { name: /confirmar/i }));

    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    const cuerpo = fetchMock.mock.calls[0][1].body as FormData;
    expect(cuerpo.get("tipo")).toBe("SOLICITUD_SUBSANACION");
    expect(cuerpo.get("dias_postergacion")).toBe("3");
  });

  test("sin vencimiento el plazo es opcional", async () => {
    fetchMock.mockResolvedValue({ status: 201, ok: true, json: async () => ({}) });
    render(
      <AccionesTicket
        codigo="FIS-2026-0147"
        accionesPermitidas={["SOLICITUD_SUBSANACION"]}
        puedeParticipar
        diasMaximosPostergacion={10}
      />,
    );

    fireEvent.click(
      screen.getByRole("button", { name: /solicitar nueva subsanación/i }),
    );
    fireEvent.change(screen.getByLabelText("Comentario"), {
      target: { value: "Falta documentación." },
    });
    fireEvent.click(screen.getByRole("button", { name: /confirmar/i }));

    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    const cuerpo = fetchMock.mock.calls[0][1].body as FormData;
    expect(cuerpo.get("dias_postergacion")).toBeNull();
  });

  test("permite activar el nuevo plazo cuando el ticket no está vencido", async () => {
    fetchMock.mockResolvedValue({ status: 201, ok: true, json: async () => ({}) });
    render(
      <AccionesTicket
        codigo="FIS-2026-0147"
        accionesPermitidas={["SOLICITUD_SUBSANACION"]}
        puedeParticipar
        diasMaximosPostergacion={10}
      />,
    );

    fireEvent.click(
      screen.getByRole("button", { name: /solicitar nueva subsanación/i }),
    );
    fireEvent.change(screen.getByLabelText("Comentario"), {
      target: { value: "Falta documentación." },
    });
    fireEvent.click(
      screen.getByRole("checkbox", { name: /agregar nuevo plazo/i }),
    );
    fireEvent.click(screen.getByRole("button", { name: /confirmar/i }));

    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    const cuerpo = fetchMock.mock.calls[0][1].body as FormData;
    expect(cuerpo.get("dias_postergacion")).toBe("1");
  });
});
