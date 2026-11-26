import { fireEvent, render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { Selector } from "./selector";

function opciones() {
  return (
    <>
      <option value="">Todas</option>
      <option value="obras">Obras</option>
      <option value="aseo" disabled>
        Aseo
      </option>
    </>
  );
}

test("abre el menú, elige una opción y cierra", () => {
  const onChange = vi.fn();
  render(
    <Selector aria-label="Área" value="" onChange={onChange}>
      {opciones()}
    </Selector>,
  );

  const selector = screen.getByRole("combobox", { name: "Área" });
  fireEvent.click(selector);

  expect(selector.getAttribute("aria-expanded")).toBe("true");
  const aseo = screen.getByRole("option", { name: "Aseo" }) as HTMLButtonElement;
  expect(aseo.disabled).toBe(true);
  fireEvent.click(aseo);
  expect(onChange).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("option", { name: "Obras" }));

  expect(onChange).toHaveBeenCalledTimes(1);
  expect(onChange.mock.calls[0][0].target.value).toBe("obras");
  expect(selector.getAttribute("aria-expanded")).toBe("false");
});

test("envía el valor al formulario mediante un input oculto", () => {
  render(
    <form aria-label="Filtros">
      <Selector name="area" defaultValue="" aria-label="Área">
        {opciones()}
      </Selector>
    </form>,
  );

  const formulario = screen.getByRole("form", {
    name: "Filtros",
  }) as HTMLFormElement;
  fireEvent.click(screen.getByRole("combobox", { name: "Área" }));
  fireEvent.click(screen.getByRole("option", { name: "Obras" }));

  const input = formulario.querySelector(
    'input[name="area"]',
  ) as HTMLInputElement;
  expect(input.value).toBe("obras");
});

test("muestra el menú dentro del diálogo que contiene al selector", () => {
  render(
    <dialog open>
      <Selector aria-label="Empresa" defaultValue="">
        {opciones()}
      </Selector>
    </dialog>,
  );

  fireEvent.click(screen.getByRole("combobox", { name: "Empresa" }));

  expect(screen.getByRole("listbox").closest("dialog")).not.toBeNull();
});

test("permite elegir con teclado", () => {
  const onChange = vi.fn();
  render(
    <Selector aria-label="Área" value="" onChange={onChange}>
      {opciones()}
    </Selector>,
  );

  const selector = screen.getByRole("combobox", { name: "Área" });
  fireEvent.keyDown(selector, { key: "ArrowDown" });
  fireEvent.keyDown(selector, { key: "ArrowDown" });
  fireEvent.keyDown(selector, { key: "Enter" });

  expect(onChange.mock.calls[0][0].target.value).toBe("obras");
});
