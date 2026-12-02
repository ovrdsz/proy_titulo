import { act, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import { MapaReferencial } from "./mapa-simulado";

vi.mock("next/script", async () => {
  const { useEffect, useRef } = await import("react");
  function ScriptMock({ onReady }: { onReady?: () => void }) {
    const listo = useRef(onReady);
    listo.current = onReady;
    useEffect(() => {
      listo.current?.();
    }, []);
    return null;
  }
  return { default: ScriptMock };
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("MapaReferencial", () => {
  test("mueve el pin y actualiza las coordenadas al arrastrarlo", () => {
    vi.stubEnv("NEXT_PUBLIC_GOOGLE_MAPS_API_KEY", "clave-prueba");
    let arrastrar: (() => void) | undefined;
    const alCambiar = vi.fn();

    class MapaMock {
      constructor(
        public contenedor: HTMLElement,
        public opciones: unknown,
      ) {}
      panTo() {}
    }
    class MarcadorMock {
      constructor(public opciones: { draggable: boolean }) {}
      addListener(_evento: string, manejador: () => void) {
        arrastrar = manejador;
      }
      getPosition() {
        return { lat: () => -33.443, lng: () => -70.654 };
      }
      setPosition() {}
    }

    vi.stubGlobal("google", {
      maps: { Map: MapaMock, Marker: MarcadorMock },
    });

    render(
      <MapaReferencial
        coords="-33.442140, -70.653400"
        onCoordsChange={alCambiar}
      />,
    );

    expect(screen.getByTestId("mapa-google")).toBeTruthy();
    expect(screen.queryByText("Vista referencial")).toBeNull();
    expect(arrastrar).toBeTypeOf("function");

    act(() => arrastrar?.());

    expect(alCambiar).toHaveBeenCalledWith("-33.443000, -70.654000");
  });

  test("mantiene la vista referencial si no hay clave", () => {
    vi.stubEnv("NEXT_PUBLIC_GOOGLE_MAPS_API_KEY", "");

    render(<MapaReferencial coords="-33.442140, -70.653400" />);

    expect(screen.getByText("Vista referencial")).toBeTruthy();
  });

  test("mantiene la vista referencial si las coordenadas no son válidas", () => {
    vi.stubEnv("NEXT_PUBLIC_GOOGLE_MAPS_API_KEY", "clave-prueba");

    render(<MapaReferencial coords="Av. Principal 1220" />);

    expect(screen.getByText("Vista referencial")).toBeTruthy();
  });
});
