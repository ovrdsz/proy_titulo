import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";

import { BotonImprimir } from "./boton-imprimir";

afterEach(() => {
  vi.restoreAllMocks();
});

test("adelanta la carga de las imágenes pendientes antes de imprimir", async () => {
  const imagen = document.createElement("img");
  Object.defineProperty(imagen, "complete", { value: false });
  const decode = vi.fn(() => Promise.resolve());
  imagen.decode = decode;
  document.body.appendChild(imagen);

  const imprimir = vi.spyOn(window, "print").mockImplementation(() => {});

  render(<BotonImprimir />);
  fireEvent.click(screen.getByRole("button", { name: /imprimir/i }));

  await waitFor(() => expect(imprimir).toHaveBeenCalled());
  expect(imagen.loading).toBe("eager");
  expect(decode).toHaveBeenCalled();

  imagen.remove();
});
