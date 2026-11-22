import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, test } from "vitest";

import { FiltrosDesplegables } from "./filtros-desplegables";

describe("FiltrosDesplegables", () => {
  test("arranca cerrado y despliega el panel al presionar Filtrar", () => {
    render(
      <FiltrosDesplegables activos={0}>
        <input aria-label="Código" />
      </FiltrosDesplegables>,
    );

    const boton = screen.getByRole("button", { name: /filtrar/i });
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

  test("puede volver a cerrarse", () => {
    render(
      <FiltrosDesplegables activos={0} abiertoInicial>
        <input aria-label="Código" />
      </FiltrosDesplegables>,
    );

    const boton = screen.getByRole("button", { name: /filtrar/i });
    expect(boton.getAttribute("aria-expanded")).toBe("true");

    fireEvent.click(boton);

    expect(boton.getAttribute("aria-expanded")).toBe("false");
    expect(screen.getByLabelText("Código")).toBeTruthy();
  });

  test("muestra el conteo de filtros activos", () => {
    render(
      <FiltrosDesplegables activos={3}>
        <input aria-label="Código" />
      </FiltrosDesplegables>,
    );

    expect(
      screen.getByRole("button", { name: /filtrar \(3 filtros activos\)/i }),
    ).toBeTruthy();
  });

  test("no muestra conteo cuando no hay filtros activos", () => {
    render(
      <FiltrosDesplegables activos={0}>
        <input aria-label="Código" />
      </FiltrosDesplegables>,
    );

    expect(screen.getByRole("button", { name: /^filtrar$/i })).toBeTruthy();
  });

  test("muestra el resumen de resultados en la barra", () => {
    render(
      <FiltrosDesplegables activos={0} resumen="Mostrando 10 de 47 resultados">
        <input aria-label="Código" />
      </FiltrosDesplegables>,
    );

    expect(screen.getByText("Mostrando 10 de 47 resultados")).toBeTruthy();
  });

  test("alinea las acciones a la derecha cuando no hay resumen", () => {
    const { container } = render(
      <FiltrosDesplegables activos={0} acciones={<button>Buscar</button>}>
        <input aria-label="Código" />
      </FiltrosDesplegables>,
    );

    expect(container.firstElementChild?.className).toContain("justify-end");
  });

  test("permite personalizar el texto del botón", () => {
    render(
      <FiltrosDesplegables
        activos={0}
        textoBoton="Más filtros"
        textoBotonAbierto="Menos filtros"
      >
        <input aria-label="Código" />
      </FiltrosDesplegables>,
    );

    const boton = screen.getByRole("button", { name: /más filtros/i });
    fireEvent.click(boton);
    expect(screen.getByRole("button", { name: /menos filtros/i })).toBeTruthy();
  });

  test("puede mostrar las acciones después del botón", () => {
    render(
      <FiltrosDesplegables
        activos={0}
        botonPrimero
        acciones={<a href="/exportar">Exportar</a>}
      >
        <input aria-label="Código" />
      </FiltrosDesplegables>,
    );

    const boton = screen.getByRole("button", { name: /^filtrar$/i });
    const accion = screen.getByRole("link", { name: /exportar/i });
    expect(
      boton.compareDocumentPosition(accion) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  test("muestra acciones junto al botón, fuera del panel desplegable", () => {
    render(
      <FiltrosDesplegables
        activos={0}
        acciones={<a href="/exportar">Exportar</a>}
      >
        <input aria-label="Código" />
      </FiltrosDesplegables>,
    );

    const accion = screen.getByRole("link", { name: /exportar/i });
    const boton = screen.getByRole("button", { name: /^filtrar$/i });
    const panel = document.getElementById(
      boton.getAttribute("aria-controls") ?? "",
    );

    expect(panel?.contains(accion)).toBe(false);
    expect(accion.getAttribute("href")).toBe("/exportar");
  });
});
