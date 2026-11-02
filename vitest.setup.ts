import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

afterEach(() => {
  cleanup();
});

if (typeof URL.createObjectURL !== "function") {
  URL.createObjectURL = () => "blob:mock";
}

if (typeof URL.revokeObjectURL !== "function") {
  URL.revokeObjectURL = () => {};
}

if (typeof Element.prototype.scrollIntoView !== "function") {
  Element.prototype.scrollIntoView = () => {};
}

// jsdom no implementa los modos de `<dialog>`; basta con reflejar `open` para
// que los componentes puedan montarse. El fondo inerte y el ciclo de foco son
// del navegador y se verifican ahí, no aquí.
if (typeof HTMLDialogElement !== "undefined") {
  if (!HTMLDialogElement.prototype.showModal) {
    HTMLDialogElement.prototype.showModal = function showModal() {
      this.setAttribute("open", "");
    };
  }
  if (!HTMLDialogElement.prototype.close) {
    HTMLDialogElement.prototype.close = function close() {
      this.removeAttribute("open");
    };
  }
}

if (typeof globalThis.IntersectionObserver === "undefined") {
  class ObservadorNulo {
    observe() {}
    unobserve() {}
    disconnect() {}
    takeRecords() {
      return [];
    }
  }
  globalThis.IntersectionObserver =
    ObservadorNulo as unknown as typeof IntersectionObserver;
}

if (typeof globalThis.ResizeObserver === "undefined") {
  class ObservadorTamano {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  globalThis.ResizeObserver = ObservadorTamano as unknown as typeof ResizeObserver;
}

// jsdom no implementa el decodificado ni el dibujado de imágenes; expone
// `getContext` y `toBlob` como funciones que no hacen nada. Estos respaldos
// permiten ejercitar `redimensionarFoto` en los tests; cada test puede
// reemplazarlos con `vi.spyOn` si necesita controlar las dimensiones.
if (typeof globalThis.createImageBitmap !== "function") {
  globalThis.createImageBitmap = (async () => ({
    width: 1600,
    height: 1200,
    close: () => {},
  })) as unknown as typeof createImageBitmap;
}

const contextoFalso = {
  drawImage() {},
} as unknown as CanvasRenderingContext2D;

const proto = globalThis.HTMLCanvasElement?.prototype;

if (proto) {
  proto.getContext = (() =>
    contextoFalso) as unknown as typeof proto.getContext;
  proto.toBlob = function toBlob(callback, tipo) {
    callback(new Blob(["imagen"], { type: tipo ?? "image/jpeg" }));
  } as typeof proto.toBlob;
}
