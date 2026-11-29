import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, test, vi } from "vitest";

import { logout } from "@/lib/acciones";
import type { ResumenNotificaciones } from "@/lib/notificaciones";
import type { UsuarioSesion } from "@/lib/sesion";
import { BarraSuperior } from "./barra-superior";

vi.mock("@/lib/acciones", () => ({ logout: vi.fn() }));

vi.mock("next/link", async () => {
  const { createElement } = await import("react");
  return {
    default: ({
      children,
      ...props
    }: {
      children?: ReactNode;
      href?: string;
      className?: string;
      onClick?: () => void;
    }) => createElement("a", props, children),
  };
});

const usuario: UsuarioSesion = {
  id: 1,
  nombre: "Carolina Vega",
  correo: "carolina.vega@nacimiento.cl",
  rol: "MUNICIPAL",
  cargo: "INSPECTOR",
  empresa: null,
};

const PAGINA: ResumenNotificaciones = {
  noLeidas: 2,
  total: 2,
  notificaciones: [
    {
      id: 1,
      tipo: "RESPUESTA",
      codigo: "FIS-2026-0147",
      href: "/tickets/FIS-2026-0147",
      texto: "El supervisor respondió el ticket FIS-2026-0147.",
      leida: false,
      cuando: "hace 5 min",
    },
    {
      id: 2,
      tipo: "CREACION",
      codigo: "FIS-2026-0146",
      href: "/tickets/FIS-2026-0146",
      texto: "Se te asignó el ticket FIS-2026-0146.",
      leida: true,
      cuando: "hace 1 h",
    },
  ],
};

const VACIA: ResumenNotificaciones = {
  noLeidas: 0,
  total: 0,
  notificaciones: [],
};

const fetchMock = vi.fn();

function respuestaJson(cuerpo: unknown) {
  return { ok: true, status: 200, json: async () => cuerpo } as Response;
}

function renderBarra(inicial: ResumenNotificaciones = PAGINA) {
  return render(
    <BarraSuperior
      usuario={usuario}
      notificacionesIniciales={inicial}
    />,
  );
}

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
  fetchMock.mockReset();
  fetchMock.mockResolvedValue(respuestaJson(PAGINA));
  vi.mocked(logout).mockClear();
});

describe("BarraSuperior", () => {
  test("la barra fija queda por encima de los adjuntos de la bitácora", () => {
    const { container } = renderBarra();

    const barra = container.querySelector("header");
    expect(barra?.className).toContain("sticky");
    expect(barra?.className).toContain("z-20");
  });

  test("muestra el contador inicial sin pedir datos al montar", () => {
    renderBarra();

    expect(
      screen.getByRole("button", { name: "Notificaciones, 2 sin leer" }),
    ).toBeTruthy();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test("lista las notificaciones y enlaza al ticket", () => {
    renderBarra();

    fireEvent.click(screen.getByRole("button", { name: /notificaciones/i }));

    expect(
      screen.getByText("El supervisor respondió el ticket FIS-2026-0147."),
    ).toBeTruthy();
    const enlaces = screen.getAllByRole("link");
    expect(
      enlaces.some(
        (enlace) =>
          enlace.getAttribute("href") === "/tickets/FIS-2026-0147",
      ),
    ).toBe(true);
  });

  test("enlaza los avisos de contrato a su detalle", () => {
    renderBarra({
      noLeidas: 1,
      total: 1,
      notificaciones: [
        {
          id: 9,
          tipo: "POR_VENCER_CONTRATO",
          codigo: "CT-2026-001",
          href: "/contratos/CT-2026-001",
          texto: "El contrato CT-2026-001 vence el 30-11-2026.",
          leida: false,
          cuando: "hace 1 min",
        },
      ],
    });

    fireEvent.click(screen.getByRole("button", { name: /notificaciones/i }));

    expect(screen.getByText("Contrato por vencer")).toBeTruthy();
    expect(
      screen
        .getAllByRole("link")
        .some(
          (enlace) =>
            enlace.getAttribute("href") === "/contratos/CT-2026-001",
        ),
    ).toBe(true);
  });

  test("muestra el evento y el código del ticket", () => {
    renderBarra();

    fireEvent.click(screen.getByRole("button", { name: /notificaciones/i }));

    expect(screen.getByText("Respuesta recibida")).toBeTruthy();
    expect(screen.getByText("Observación creada")).toBeTruthy();
    expect(screen.getByText("FIS-2026-0147")).toBeTruthy();
  });

  test("al elegir una notificación se cierra el panel", () => {
    renderBarra();

    const boton = screen.getByRole("button", { name: /notificaciones/i });
    fireEvent.click(boton);
    expect(boton.getAttribute("aria-expanded")).toBe("true");

    fireEvent.click(
      screen.getByRole("link", {
        name: /respondió el ticket FIS-2026-0147/,
      }),
    );

    expect(boton.getAttribute("aria-expanded")).toBe("false");
  });

  test("al abrir una notificación sin leer la marca y baja el contador", () => {
    renderBarra();

    fireEvent.click(screen.getByRole("button", { name: /notificaciones/i }));
    fireEvent.click(
      screen.getByRole("link", {
        name: /respondió el ticket FIS-2026-0147/,
      }),
    );

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/notificaciones/marcar-leidas",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ ids: [1] }),
      }),
    );
    expect(
      screen.getByRole("button", { name: "Notificaciones, 1 sin leer" }),
    ).toBeTruthy();
  });

  test("refresca las notificaciones cada pocos segundos", async () => {
    vi.useFakeTimers();
    try {
      const actualizada: ResumenNotificaciones = {
        noLeidas: 1,
        total: 1,
        notificaciones: [
          {
            id: 3,
            tipo: "CIERRE",
            codigo: "FIS-2026-0148",
            href: "/tickets/FIS-2026-0148",
            texto: "El ticket FIS-2026-0148 fue cerrado.",
            leida: false,
            cuando: "hace 1 min",
          },
        ],
      };
      renderBarra();
      fetchMock.mockResolvedValue(respuestaJson(actualizada));

      await act(async () => {
        await vi.advanceTimersByTimeAsync(5_000);
      });

      expect(fetchMock).toHaveBeenCalledWith("/api/notificaciones");
      expect(
        screen.getByRole("button", { name: "Notificaciones, 1 sin leer" }),
      ).toBeTruthy();
    } finally {
      vi.useRealTimers();
    }
  });

  test("cierra la sesión cuando el backend responde 401", async () => {
    vi.useFakeTimers();
    try {
      renderBarra();
      fetchMock.mockResolvedValue({
        ok: false,
        status: 401,
        json: async () => ({}),
      } as Response);

      await act(async () => {
        await vi.advanceTimersByTimeAsync(5_000);
      });

      expect(logout).toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });

  test("no consulta con la pestaña oculta y consulta al volver a ella", async () => {
    vi.useFakeTimers();
    const visibilidad = vi.spyOn(document, "visibilityState", "get");
    visibilidad.mockReturnValue("hidden");
    try {
      renderBarra();

      await act(async () => {
        await vi.advanceTimersByTimeAsync(5_000);
      });
      expect(fetchMock).not.toHaveBeenCalled();

      visibilidad.mockReturnValue("visible");
      await act(async () => {
        document.dispatchEvent(new Event("visibilitychange"));
      });

      expect(fetchMock).toHaveBeenCalledWith("/api/notificaciones");
    } finally {
      visibilidad.mockRestore();
      vi.useRealTimers();
    }
  });

  test("no pisa el contador mientras se marca una notificación", async () => {
    vi.useFakeTimers();
    let resolverMarcar: ((respuesta: Response) => void) | undefined;
    const marcarPendiente = new Promise<Response>((resolve) => {
      resolverMarcar = resolve;
    });
    fetchMock.mockImplementation(
      async (url: RequestInfo | URL, init?: RequestInit) => {
        if (init?.method === "POST") return marcarPendiente;
        return respuestaJson(PAGINA);
      },
    );

    try {
      renderBarra();

      await act(async () => {
        fireEvent.click(
          screen.getByRole("button", { name: /notificaciones/i }),
        );
      });
      await act(async () => {
        fireEvent.click(
          screen.getByRole("link", {
            name: /respondió el ticket FIS-2026-0147/,
          }),
        );
      });

      expect(
        screen.getByRole("button", { name: "Notificaciones, 1 sin leer" }),
      ).toBeTruthy();

      const consultasPrevias = fetchMock.mock.calls.filter(
        ([url]) => url === "/api/notificaciones",
      ).length;

      await act(async () => {
        await vi.advanceTimersByTimeAsync(5_000);
      });

      expect(
        fetchMock.mock.calls.filter(
          ([url]) => url === "/api/notificaciones",
        ).length,
      ).toBe(consultasPrevias);
      expect(
        screen.getByRole("button", { name: "Notificaciones, 1 sin leer" }),
      ).toBeTruthy();

      await act(async () => {
        resolverMarcar?.(respuestaJson({ marcadas: 1, no_leidas: 1 }));
        await marcarPendiente;
      });
    } finally {
      vi.useRealTimers();
    }
  });

  test("la lista se desplaza internamente y avisa cuando no hay más", () => {
    renderBarra();
    fireEvent.click(screen.getByRole("button", { name: /notificaciones/i }));

    const lista = screen.getByRole("list");
    expect(lista.className).toContain("overflow-y-auto");
    expect(lista.className).toContain("max-h-");
    expect(
      screen.getByText("No hay más notificaciones de los últimos 2 meses"),
    ).toBeTruthy();
  });

  test("carga la página siguiente al llegar al final de la lista", async () => {
    type Callback = (entradas: { isIntersecting: boolean }[]) => void;
    const observadores: Callback[] = [];
    class ObservadorFalso {
      constructor(callback: Callback) {
        observadores.push(callback);
      }
      observe() {}
      unobserve() {}
      disconnect() {}
      takeRecords() {
        return [];
      }
    }
    const original = globalThis.IntersectionObserver;
    globalThis.IntersectionObserver =
      ObservadorFalso as unknown as typeof IntersectionObserver;

    const conMas: ResumenNotificaciones = {
      noLeidas: 2,
      total: 3,
      notificaciones: PAGINA.notificaciones,
    };
    const segundaPagina: ResumenNotificaciones = {
      noLeidas: 2,
      total: 3,
      notificaciones: [
        {
          id: 3,
          tipo: "CIERRE",
          codigo: "FIS-2026-0148",
          href: "/tickets/FIS-2026-0148",
          texto: "El ticket FIS-2026-0148 fue cerrado.",
          leida: true,
          cuando: "hace 2 h",
        },
      ],
    };
    fetchMock.mockImplementation(async (url: RequestInfo | URL) => {
      if (url === "/api/notificaciones?page=2") {
        return respuestaJson(segundaPagina);
      }
      return respuestaJson(conMas);
    });

    try {
      renderBarra(conMas);
      fireEvent.click(screen.getByRole("button", { name: /notificaciones/i }));

      await act(async () => {
        observadores.at(-1)?.([{ isIntersecting: true }]);
      });

      expect(fetchMock).toHaveBeenCalledWith("/api/notificaciones?page=2");
      await waitFor(() =>
        expect(
          screen.getByText("El ticket FIS-2026-0148 fue cerrado."),
        ).toBeTruthy(),
      );
    } finally {
      globalThis.IntersectionObserver = original;
    }
  });

  test("marca como leídas y limpia el contador", async () => {
    let marcado = false;
    fetchMock.mockImplementation(
      async (_url: RequestInfo | URL, init?: RequestInit) => {
        if (init?.method === "POST") {
          marcado = true;
          return respuestaJson({ marcadas: 2, no_leidas: 0 });
        }
        return respuestaJson(marcado ? VACIA : PAGINA);
      },
    );

    renderBarra();
    fireEvent.click(screen.getByRole("button", { name: /notificaciones/i }));
    fireEvent.click(
      screen.getByRole("button", { name: "Marcar como leídas" }),
    );

    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/notificaciones/marcar-leidas",
        expect.objectContaining({ method: "POST" }),
      ),
    );
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "Notificaciones" }),
      ).toBeTruthy(),
    );
  });
});
