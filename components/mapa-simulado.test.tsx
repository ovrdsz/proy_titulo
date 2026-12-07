import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import { MapaReferencial } from "./mapa-simulado";

const estado = vi.hoisted(() => ({
  arrastrar: undefined as (() => void) | undefined,
  mapa: null as
    | {
        contenedor: HTMLElement;
        opciones: { style?: string };
      }
    | null,
  marcador: null as
    | {
        opciones: { draggable?: boolean; color?: string };
        posicion: { lat: number; lng: number };
      }
    | null,
  setWorkerUrl: vi.fn(),
}));

vi.mock("maplibre-gl", () => {
  class MapaMock {
    contenedor: HTMLElement;

    constructor(public opciones: { container: HTMLElement; style?: string }) {
      this.contenedor = opciones.container;
      estado.mapa = this;
    }
    on() {}
    panTo() {}
    remove() {}
  }

  class MarcadorMock {
    posicion = { lat: -33.44214, lng: -70.6534 };

    constructor(public opciones: { draggable?: boolean; color?: string }) {
      estado.marcador = this;
    }
    setLngLat([lng, lat]: [number, number]) {
      this.posicion = { lat, lng };
      return this;
    }
    addTo() {
      return this;
    }
    on(evento: string, manejador: () => void) {
      if (evento === "dragend") estado.arrastrar = manejador;
    }
    getLngLat() {
      return this.posicion;
    }
    remove() {}
  }

  return {
    Map: MapaMock,
    Marker: MarcadorMock,
    setWorkerUrl: estado.setWorkerUrl,
  };
});

beforeEach(() => {
  estado.arrastrar = undefined;
  estado.mapa = null;
  estado.marcador = null;
  estado.setWorkerUrl.mockClear();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("MapaReferencial", () => {
  test("usa OpenFreeMap y actualiza las coordenadas al arrastrar el pin", async () => {
    const alCambiar = vi.fn();

    render(
      <MapaReferencial
        coords="-33.442140, -70.653400"
        onCoordsChange={alCambiar}
      />,
    );

    expect(screen.getByTestId("mapa-ubicacion")).toBeTruthy();
    expect(screen.queryByText("Vista referencial")).toBeNull();

    await vi.waitFor(() => {
      expect(estado.mapa).not.toBeNull();
      expect(estado.marcador).not.toBeNull();
    });

    expect(estado.mapa?.opciones.style).toContain("openfreemap");
    expect(estado.marcador?.opciones.draggable).toBe(true);
    expect(estado.arrastrar).toBeTypeOf("function");

    estado.marcador!.posicion = { lat: -33.443, lng: -70.654 };
    act(() => estado.arrastrar?.());

    expect(alCambiar).toHaveBeenCalledWith("-33.443000, -70.654000");
  });

  test("mantiene el pin sin arrastre cuando el mapa es de solo lectura", async () => {
    render(<MapaReferencial coords="-33.442140, -70.653400" />);

    await vi.waitFor(() => {
      expect(estado.marcador).not.toBeNull();
    });

    expect(estado.marcador?.opciones.draggable).toBe(false);
  });

  test("mantiene la vista referencial si las coordenadas no son válidas", () => {
    render(<MapaReferencial coords="Av. Principal 1220" />);

    expect(screen.getByText("Vista referencial")).toBeTruthy();
    expect(estado.mapa).toBeNull();
  });

  test("indica que no hay coordenadas registradas", () => {
    render(<MapaReferencial />);

    expect(screen.getByText("Sin coordenadas registradas")).toBeTruthy();
  });
});
