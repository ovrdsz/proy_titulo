import { render, screen } from "@testing-library/react";
import { useEffect, useState } from "react";
import { beforeEach, describe, expect, test, vi } from "vitest";

/* usePathname se mockea como variable mutable: cada test ajusta la ruta y
 * re-renderiza con rerender para simular navegaciones del App Router. */
let pathname = "/tickets";

vi.mock("next/navigation", () => ({
  usePathname: () => pathname,
}));

import Template from "./template";

let montajes = 0;
let desmontajes = 0;
let instancia = 0;

function Hijo() {
  const [id] = useState(() => `instancia-${++instancia}`);
  useEffect(() => {
    montajes += 1;
    return () => {
      desmontajes += 1;
    };
  }, []);
  return <span data-testid="hijo" data-instancia={id} />;
}

describe("Template de entrada de página", () => {
  beforeEach(() => {
    pathname = "/tickets";
    montajes = 0;
    desmontajes = 0;
    instancia = 0;
  });

  test("remente al cambiar de ruta para reiniciar la animación", () => {
    const { rerender } = render(
      <Template>
        <Hijo />
      </Template>,
    );

    const primero = screen.getByTestId("hijo");
    expect(primero.dataset.instancia).toBe("instancia-1");
    expect(montajes).toBe(1);
    expect(desmontajes).toBe(0);

    // Re-render sin cambiar la ruta: no debe remontar (mismo pathname).
    rerender(
      <Template>
        <Hijo />
      </Template>,
    );
    expect(montajes).toBe(1);
    expect(desmontajes).toBe(0);

    // Navegación dentro de la misma sección (/tickets → /tickets/nuevo):
    // el contenido debe remontar para que la animación se reinicie.
    pathname = "/tickets/nuevo";
    rerender(
      <Template>
        <Hijo />
      </Template>,
    );

    const segundo = screen.getByTestId("hijo");
    expect(segundo.dataset.instancia).toBe("instancia-2");
    expect(montajes).toBe(2);
    expect(desmontajes).toBe(1);
  });
});
