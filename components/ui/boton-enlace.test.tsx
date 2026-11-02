import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, test, vi } from "vitest";

import { BotonEnlace } from "./boton-enlace";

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
    }) => createElement("a", props, children),
  };
});

describe("BotonEnlace", () => {
  test("todos el área de clic es un enlace con apariencia de botón, sin botón anidado", () => {
    const { container } = render(
      <BotonEnlace href="/tickets/nuevo">Nuevo ticket</BotonEnlace>,
    );

    expect(container.querySelector("button")).toBeNull();
    const enlace = screen.getByRole("link", { name: "Nuevo ticket" });
    expect(enlace.getAttribute("href")).toBe("/tickets/nuevo");
    expect(enlace.className).toContain("font-medium");
  });

  test("el ícono queda dentro del mismo enlace navegable", () => {
    render(
      <BotonEnlace href="/contratos/nuevo" icon={<span data-testid="icono" />}>
        Nuevo contrato
      </BotonEnlace>,
    );

    const enlace = screen.getByRole("link", { name: "Nuevo contrato" });
    const icono = document.querySelector('[data-testid="icono"]');
    expect(icono).toBeTruthy();
    expect(enlace.contains(icono)).toBe(true);
  });

  test("propaga la variante y el tamaño a las clases", () => {
    render(
      <BotonEnlace href="/tickets" variant="ghost" size="sm">
        Cancelar
      </BotonEnlace>,
    );

    const enlace = screen.getByRole("link", { name: "Cancelar" });
    expect(enlace.className).toContain("text-ink-600");
    expect(enlace.className).toContain("h-8");
  });
});
