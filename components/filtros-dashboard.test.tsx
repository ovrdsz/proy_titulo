import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

const push = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
}));

import { FiltrosDashboard } from "./filtros-dashboard";

const CATALOGOS = {
  empresas: [{ rut: "76.123.456-0", nombre: "Constructora Los Andes SpA" }],
  areas: ["Obras Municipales"],
  supervisores: [{ id: 1, nombre: "Patricia Muñoz" }],
};

function Filtros(props: {
  filtros: Parameters<typeof FiltrosDashboard>[0]["filtros"];
}) {
  return <FiltrosDashboard {...props} catalogos={CATALOGOS} />;
}

beforeEach(() => {
  push.mockReset();
});

afterEach(() => {
  cleanup();
});

function abrirPanel() {
  fireEvent.click(screen.getByRole("button", { name: /^filtrar/i }));
}

function elegirOpcion(campo: string, opcion: string) {
  fireEvent.click(screen.getByLabelText(campo));
  fireEvent.click(screen.getByRole("option", { name: opcion }));
}

function abrirMenuReporte() {
  fireEvent.click(screen.getByRole("button", { name: /Generar reporte PDF/i }));
}

function panelReporte() {
  const boton = screen.getByRole("button", {
    name: /Generar reporte PDF/i,
  });
  return document.getElementById(boton.getAttribute("aria-controls") ?? "");
}

describe("FiltrosDashboard", () => {
  test("arranca con el panel cerrado y lo despliega al presionar Filtrar", () => {
    render(<Filtros filtros={{ periodo: "30" }} />);

    const boton = screen.getByRole("button", { name: /^filtrar$/i });
    const panel = document.getElementById(
      boton.getAttribute("aria-controls") ?? "",
    );

    expect(boton.getAttribute("aria-expanded")).toBe("false");
    expect(panel).toBeTruthy();
    expect(panel?.hasAttribute("inert")).toBe(true);

    fireEvent.click(boton);

    expect(boton.getAttribute("aria-expanded")).toBe("true");
    expect(panel?.className).toContain("filtros-panel-abierto");
    expect(panel?.hasAttribute("inert")).toBe(false);
  });

  test("abre el panel y arranca abierto cuando hay filtros activos", () => {
    render(
      <Filtros
        filtros={{ periodo: "90", empresa: "Constructora Los Andes SpA" }}
      />,
    );

    const boton = screen.getByRole("button", {
      name: /filtrar \(2 filtros activos\)/i,
    });
    expect(boton.getAttribute("aria-expanded")).toBe("true");
    expect(document.body.textContent).toContain("Periodo: Últimos 90 días");
  });

  test("muestra los selectores y enlaza el reporte PDF en ambos alcances", () => {
    render(<Filtros filtros={{ periodo: "30" }} />);

    abrirPanel();

    expect(
      (screen.getByLabelText("Periodo") as HTMLButtonElement).dataset.value,
    ).toBe("30");
    expect(
      (screen.getByLabelText("Empresa") as HTMLButtonElement).dataset.value,
    ).toBe("");
    expect(
      (screen.getByLabelText("Área") as HTMLButtonElement).dataset.value,
    ).toBe("");
    expect(
      (screen.getByLabelText("Estado") as HTMLButtonElement).dataset.value,
    ).toBe("");
    expect(
      (screen.getByLabelText("Supervisor que respondió") as HTMLButtonElement)
        .dataset.value,
    ).toBe("");

    abrirMenuReporte();

    expect(
      screen.getByRole("link", { name: "Resumen" }).getAttribute("href"),
    ).toBe("/dashboard/imprimir");
    expect(
      screen.getByRole("link", { name: "Detalle completo" }).getAttribute("href"),
    ).toBe("/dashboard/imprimir?alcance=detalle");
    expect(screen.queryByRole("link", { name: /Limpiar/i })).toBeNull();
  });

  test("mantiene el botón de reporte con el panel cerrado y alterna el menú", () => {
    render(<Filtros filtros={{ periodo: "30" }} />);

    const botonFiltrar = screen.getByRole("button", { name: /^filtrar$/i });
    const panelFiltros = document.getElementById(
      botonFiltrar.getAttribute("aria-controls") ?? "",
    );
    const botonReporte = screen.getByRole("button", {
      name: /Generar reporte PDF/i,
    });

    expect(panelFiltros?.contains(botonReporte)).toBe(false);
    expect(botonReporte.getAttribute("aria-expanded")).toBe("false");
    expect(panelReporte()?.hasAttribute("inert")).toBe(true);

    fireEvent.click(botonReporte);

    expect(botonReporte.getAttribute("aria-expanded")).toBe("true");
    expect(panelReporte()?.className).toContain("reporte-menu-abierto");
    expect(panelReporte()?.className).toContain("visible");
    expect(panelReporte()?.hasAttribute("inert")).toBe(false);

    fireEvent.click(botonReporte);

    expect(botonReporte.getAttribute("aria-expanded")).toBe("false");
    expect(panelReporte()?.className).not.toContain("reporte-menu-abierto");
    expect(panelReporte()?.className).toContain("invisible");
  });

  test("cierra el menú con Escape y al presionar fuera", () => {
    render(<Filtros filtros={{ periodo: "30" }} />);

    abrirMenuReporte();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(
      screen
        .getByRole("button", { name: /Generar reporte PDF/i })
        .getAttribute("aria-expanded"),
    ).toBe("false");

    abrirMenuReporte();
    fireEvent.mouseDown(document.body);
    expect(
      screen
        .getByRole("button", { name: /Generar reporte PDF/i })
        .getAttribute("aria-expanded"),
    ).toBe("false");
  });

  test("distingue por RUT las empresas que comparten nombre", () => {
    const catalogos = {
      ...CATALOGOS,
      empresas: [
        { rut: "76.000.000-0", nombre: "Constructora Ejemplo" },
        { rut: "76.000.000-1", nombre: "Constructora Ejemplo" },
        { rut: "76.123.456-0", nombre: "Constructora Los Andes SpA" },
      ],
    };

    render(
      <FiltrosDashboard filtros={{ periodo: "30" }} catalogos={catalogos} />,
    );
    abrirPanel();

    fireEvent.click(screen.getByLabelText("Empresa"));
    const opciones = screen.getAllByRole("option").map((opcion) => ({
      value: (opcion as HTMLElement).dataset.value,
      texto: opcion.textContent,
    }));

    expect(opciones).toEqual([
      { value: "", texto: "Todas" },
      { value: "76.000.000-0", texto: "Constructora Ejemplo (76.000.000-0)" },
      { value: "76.000.000-1", texto: "Constructora Ejemplo (76.000.000-1)" },
      { value: "76.123.456-0", texto: "Constructora Los Andes SpA" },
    ]);
  });

  test("actualiza la URL al cambiar un selector y propaga los filtros al reporte", () => {
    render(
      <Filtros
        filtros={{
          periodo: "90",
          empresa: "Constructora Los Andes SpA",
          estado: "ABIERTO",
        }}
      />,
    );

    abrirMenuReporte();

    expect(
      screen.getByRole("link", { name: "Resumen" }).getAttribute("href"),
    ).toBe(
      "/dashboard/imprimir?periodo=90&empresa=Constructora+Los+Andes+SpA&estado=ABIERTO",
    );
    expect(
      screen
        .getByRole("link", { name: "Detalle completo" })
        .getAttribute("href"),
    ).toBe(
      "/dashboard/imprimir?periodo=90&empresa=Constructora+Los+Andes+SpA&estado=ABIERTO&alcance=detalle",
    );
    expect(
      screen.getByRole("link", { name: /Limpiar/i }).getAttribute("href"),
    ).toBe("/dashboard");

    elegirOpcion("Área", "Obras Municipales");

    expect(push).toHaveBeenCalledWith(
      "/dashboard?periodo=90&empresa=Constructora+Los+Andes+SpA&area=Obras+Municipales&estado=ABIERTO",
    );
  });

  test("muestra el rango personalizado y lo propaga al reporte", () => {
    render(
      <Filtros
        filtros={{
          periodo: "personalizado",
          desde: "2026-04-01",
          hasta: "2026-05-31",
        }}
      />,
    );

    expect(document.body.textContent).toContain(
      "Periodo: 01-04-2026 a 31-05-2026",
    );
    expect((screen.getByLabelText("Desde") as HTMLInputElement).value).toBe(
      "2026-04-01",
    );
    expect((screen.getByLabelText("Hasta") as HTMLInputElement).value).toBe(
      "2026-05-31",
    );

    abrirMenuReporte();

    expect(
      screen.getByRole("link", { name: "Resumen" }).getAttribute("href"),
    ).toBe(
      "/dashboard/imprimir?periodo=personalizado&desde=2026-04-01&hasta=2026-05-31",
    );
  });

  test("precarga un rango al elegir personalizado", () => {
    render(<Filtros filtros={{ periodo: "30" }} />);
    abrirPanel();

    elegirOpcion("Periodo", "Rango personalizado");

    const url = push.mock.calls.at(-1)?.[0] as string;
    expect(url).toContain("periodo=personalizado&desde=");
    expect(url).toContain("&hasta=");
  });

  test("limpia el rango al volver a un período predefinido", () => {
    render(
      <Filtros
        filtros={{
          periodo: "personalizado",
          desde: "2026-04-01",
          hasta: "2026-05-31",
          empresa: "Constructora Los Andes SpA",
        }}
      />,
    );

    elegirOpcion("Periodo", "Últimos 90 días");

    expect(push).toHaveBeenCalledWith(
      "/dashboard?periodo=90&empresa=Constructora+Los+Andes+SpA",
    );
  });

  test("al elegir un alcance bloquea la interfaz y muestra el loader central", () => {
    const { container } = render(<Filtros filtros={{ periodo: "30" }} />);

    abrirPanel();
    abrirMenuReporte();

    fireEvent.click(screen.getByRole("link", { name: "Detalle completo" }));

    expect(
      screen.getByRole("status", { name: /Generando reporte PDF/i }),
    ).toBeTruthy();
    expect(container.querySelector(".loader-reporte")).toBeTruthy();
    expect(
      (
        screen.getByRole("button", {
          name: /Generando reporte/i,
        }) as HTMLButtonElement
      ).disabled,
    ).toBe(true);
    expect(
      (screen.getByLabelText("Periodo") as HTMLSelectElement).disabled,
    ).toBe(true);
  });
});
