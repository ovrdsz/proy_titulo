import { fireEvent, render, screen, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, test, vi } from "vitest";

import type { UsuarioSesion } from "@/lib/sesion";
import { BarraLateral } from "./barra-lateral";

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

vi.mock("next/image", async () => {
  const { createElement } = await import("react");
  return {
    default: ({ alt, ...props }: Record<string, unknown>) =>
      createElement("img", { ...props, alt }),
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

function renderBarra(
  abierto: boolean,
  onCerrar?: () => void,
  usuarioSesion: UsuarioSesion = usuario,
) {
  return render(
    <BarraLateral
      active="dashboard"
      usuario={usuarioSesion}
      abierto={abierto}
      onCerrar={onCerrar}
    />,
  );
}

describe("BarraLateral", () => {
  test("con el menú cerrado el drawer sigue montado pero oculto para la accesibilidad", () => {
    const { container } = renderBarra(false);
    const dialogo = container.querySelector("[role='dialog']");

    expect(dialogo).toBeTruthy();
    expect(dialogo?.getAttribute("aria-hidden")).toBe("true");
    expect(dialogo?.getAttribute("inert")).toBe("");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  test("al abrir lleva el foco al botón de cerrar", () => {
    renderBarra(true);

    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: "Cerrar menú" }),
    );
  });

  test("abierto expone el diálogo y se cierra al elegir un ítem", () => {
    const onCerrar = vi.fn();
    renderBarra(true, onCerrar);

    const dialogo = screen.getByRole("dialog", {
      name: "Menú de navegación",
    });

    fireEvent.click(within(dialogo).getByRole("link", { name: "Tickets" }));

    expect(onCerrar).toHaveBeenCalledTimes(1);
  });

  test("se cierra al tocar el fondo", () => {
    const onCerrar = vi.fn();
    const { container } = renderBarra(true, onCerrar);

    const fondo = container.querySelector("[role='dialog']")
      ?.firstElementChild as HTMLElement | null;
    expect(fondo).toBeTruthy();

    fireEvent.click(fondo as HTMLElement);

    expect(onCerrar).toHaveBeenCalledTimes(1);
  });

  test("se cierra con el botón de cerrar", () => {
    const onCerrar = vi.fn();
    renderBarra(true, onCerrar);

    fireEvent.click(screen.getByRole("button", { name: "Cerrar menú" }));

    expect(onCerrar).toHaveBeenCalledTimes(1);
  });

  test("oculta administración a un municipal sin cargo administrador", () => {
    renderBarra(false);

    expect(
      screen.queryByRole("link", { name: "Administración" }),
    ).toBeNull();
    expect(screen.queryByRole("link", { name: "Auditoría" })).toBeNull();
  });

  test("muestra administración al administrador municipal", () => {
    renderBarra(false, undefined, { ...usuario, cargo: "ADMINISTRADOR" });

    expect(
      screen.getByRole("link", { name: "Administración" }),
    ).toBeTruthy();
    expect(screen.getByRole("link", { name: "Auditoría" })).toBeTruthy();
  });

  test("muestra administración al director sin auditoría", () => {
    renderBarra(false, undefined, { ...usuario, cargo: "DIRECTOR" });

    expect(
      screen.getByRole("link", { name: "Administración" }),
    ).toBeTruthy();
    expect(screen.queryByRole("link", { name: "Auditoría" })).toBeNull();
  });
});
