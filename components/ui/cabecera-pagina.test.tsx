import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";

import { CabeceraPagina } from "./cabecera-pagina";

test("muestra título, descripción y acciones", () => {
  render(
    <CabeceraPagina
      titulo="Tickets"
      descripcion="Gestión de observaciones"
      acciones={<button type="button">Nuevo ticket</button>}
    />,
  );

  expect(
    screen.getByRole("heading", { level: 1, name: "Tickets" }),
  ).toBeTruthy();
  expect(screen.getByText("Gestión de observaciones")).toBeTruthy();
  expect(screen.getByRole("button", { name: "Nuevo ticket" })).toBeTruthy();
});
