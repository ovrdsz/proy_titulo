import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, test, vi } from "vitest";
import type { FotoTicket } from "@/lib/tickets";
import { GaleriaFotos } from "./galeria-fotos";

vi.mock("next/image", async () => {
  const { createElement } = await import("react");
  return {
    default: ({
      src,
      alt,
      draggable,
      onError,
    }: {
      src: string;
      alt: string;
      draggable?: boolean;
      onError?: () => void;
    }) => createElement("img", { src, alt, draggable, onError }),
  };
});

const fotos: FotoTicket[] = [
  { id: 1, nombre: "IMG_1034.jpg", url: "/media/1.jpg" },
  { id: 2, nombre: "IMG_1035.jpg", url: "/media/2.jpg" },
  { id: 3, nombre: "IMG_1036.jpg", url: "/media/3.jpg" },
];

function abrir(indice = 0) {
  fireEvent.click(
    screen.getAllByRole("button", { name: /ampliar/i })[indice],
  );
}

describe("GaleriaFotos", () => {
  test("muestra una miniatura por fotografía sin visor abierto", () => {
    render(<GaleriaFotos fotos={fotos} />);

    expect(screen.getAllByRole("button", { name: /ampliar/i })).toHaveLength(3);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  test("abre el visor con la fotografía elegida, contador y nombre", () => {
    render(<GaleriaFotos fotos={fotos} />);

    abrir(1);

    expect(screen.getByRole("dialog")).toBeDefined();
    expect(screen.getByText("2 / 3")).toBeDefined();
    expect(screen.getByText("IMG_1035.jpg")).toBeDefined();
  });

  test("navega con las flechas de forma cíclica", () => {
    render(<GaleriaFotos fotos={fotos} />);
    abrir(2);

    fireEvent.click(screen.getByRole("button", { name: /siguiente/i }));
    expect(screen.getByText("1 / 3")).toBeDefined();

    fireEvent.click(screen.getByRole("button", { name: /anterior/i }));
    expect(screen.getByText("3 / 3")).toBeDefined();
  });

  test("navega con el teclado y cierra con Escape", () => {
    render(<GaleriaFotos fotos={fotos} />);
    abrir(0);

    fireEvent.keyDown(window, { key: "ArrowRight" });
    expect(screen.getByText("2 / 3")).toBeDefined();

    fireEvent.keyDown(window, { key: "ArrowLeft" });
    expect(screen.getByText("1 / 3")).toBeDefined();

    // Escape lo resuelve el <dialog> nativo con el evento `cancel`.
    fireEvent(
      screen.getByRole("dialog"),
      new Event("cancel", { cancelable: true, bubbles: true }),
    );
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  test("cierra con el botón de cerrar y con click en el fondo", () => {
    render(<GaleriaFotos fotos={fotos} />);

    abrir(0);
    fireEvent.click(screen.getByRole("button", { name: /cerrar visor/i }));
    expect(screen.queryByRole("dialog")).toBeNull();

    abrir(0);
    fireEvent.click(screen.getByRole("dialog"));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  test("cierra al pulsar el espacio libre del visor, no la imagen", () => {
    render(<GaleriaFotos fotos={fotos} />);
    abrir(0);

    fireEvent.click(
      within(screen.getByRole("dialog")).getByRole("img", {
        name: "IMG_1034.jpg",
      }),
    );
    expect(screen.queryByRole("dialog")).not.toBeNull();

    fireEvent.click(screen.getByTestId("area-visor"));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  test("el deslizamiento no cierra el visor al emitirse un click posterior", () => {
    render(<GaleriaFotos fotos={fotos} />);
    abrir(0);
    const area = screen.getByTestId("area-visor");

    fireEvent.touchStart(area, { touches: [{ clientX: 200 }] });
    fireEvent.touchEnd(area, { changedTouches: [{ clientX: 80 }] });
    fireEvent.click(area);

    expect(screen.getByText("2 / 3")).toBeDefined();
    expect(screen.queryByRole("dialog")).not.toBeNull();
  });

  test("cambia de fotografía al deslizar en el móvil", () => {
    render(<GaleriaFotos fotos={fotos} />);
    abrir(0);
    const area = screen.getByTestId("area-visor");

    fireEvent.touchStart(area, { touches: [{ clientX: 200 }] });
    fireEvent.touchEnd(area, { changedTouches: [{ clientX: 80 }] });
    expect(screen.getByText("2 / 3")).toBeDefined();

    fireEvent.touchStart(area, { touches: [{ clientX: 80 }] });
    fireEvent.touchEnd(area, { changedTouches: [{ clientX: 220 }] });
    expect(screen.getByText("1 / 3")).toBeDefined();
  });

  test("la imagen ampliada no se puede arrastrar ni seleccionar", () => {
    render(<GaleriaFotos fotos={fotos} />);
    abrir(0);

    const imagen = within(screen.getByRole("dialog")).getByRole("img", {
      name: "IMG_1034.jpg",
    });
    expect(imagen.getAttribute("draggable")).toBe("false");
    expect(screen.getByTestId("area-visor").className).toContain("select-none");
  });

  test("reemplaza una fotografía ilegible por un aviso sin abrir el visor", () => {
    render(<GaleriaFotos fotos={fotos} />);

    fireEvent.error(
      screen.getByRole("img", { name: "IMG_1035.jpg" }),
    );

    expect(screen.getByText("Archivo no disponible")).toBeDefined();
    expect(screen.queryByRole("button", { name: /ampliar img_1035/i })).toBeNull();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  test("no cambia si el deslizamiento es corto", () => {
    render(<GaleriaFotos fotos={fotos} />);
    abrir(0);
    const area = screen.getByTestId("area-visor");

    fireEvent.touchStart(area, { touches: [{ clientX: 200 }] });
    fireEvent.touchEnd(area, { changedTouches: [{ clientX: 180 }] });

    expect(screen.getByText("1 / 3")).toBeDefined();
  });
});
