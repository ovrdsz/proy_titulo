import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import { MapaReferencial } from "./mapa-simulado";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("MapaReferencial", () => {
  test("incrusta Google Maps con la clave y las coordenadas", () => {
    vi.stubEnv("NEXT_PUBLIC_GOOGLE_MAPS_EMBED_KEY", "clave-prueba");

    render(<MapaReferencial coords="-33.442140, -70.653400" />);

    expect(
      screen
        .getByTitle("Mapa de la ubicación del ticket")
        .getAttribute("src"),
    ).toBe(
      "https://www.google.com/maps/embed/v1/place?key=clave-prueba&q=-33.44214,-70.6534&zoom=17&language=es",
    );
  });

  test("mantiene la vista referencial si no hay clave", () => {
    vi.stubEnv("NEXT_PUBLIC_GOOGLE_MAPS_EMBED_KEY", "");

    render(<MapaReferencial coords="-33.442140, -70.653400" />);

    expect(screen.getByText("Vista referencial")).toBeTruthy();
  });

  test("mantiene la vista referencial si las coordenadas no son válidas", () => {
    vi.stubEnv("NEXT_PUBLIC_GOOGLE_MAPS_EMBED_KEY", "clave-prueba");

    render(<MapaReferencial coords="Av. Principal 1220" />);

    expect(screen.getByText("Vista referencial")).toBeTruthy();
  });
});
