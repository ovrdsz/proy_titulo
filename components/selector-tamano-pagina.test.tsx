import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

const push = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
}));

import { SelectorTamanoPagina } from "./selector-tamano-pagina";

beforeEach(() => {
  push.mockReset();
});

afterEach(() => {
  cleanup();
});

function cambiarTamano(valor: string) {
  fireEvent.click(screen.getByLabelText("Artículos por página"));
  fireEvent.click(screen.getByRole("option", { name: valor }));
}

describe("SelectorTamanoPagina", () => {
  test("navega con el tamaño elegido y sin página, para volver a la primera", () => {
    render(<SelectorTamanoPagina valor={10} base="/tickets" />);

    cambiarTamano("50");

    expect(push).toHaveBeenCalledWith("/tickets?page_size=50");
  });

  test("conserva los filtros activos en la URL", () => {
    render(
      <SelectorTamanoPagina valor={10} base="/tickets?estado=ABIERTO" />,
    );

    cambiarTamano("100");

    expect(push).toHaveBeenCalledWith(
      "/tickets?estado=ABIERTO&page_size=100",
    );
  });
});
