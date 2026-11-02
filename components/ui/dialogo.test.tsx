import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, test, vi } from "vitest";

import { Dialogo } from "./dialogo";

/* El fin de la animación de salida (`animationend`) no llega a React en jsdom;
 * esa ruta se verifica en el navegador y los consumidores tienen su temporizador
 * de respaldo, que sí está cubierto en sus propios tests. */

function Ejemplo({ onCerrar = () => {} }: { onCerrar?: () => void }) {
  return (
    <Dialogo etiqueta="Prueba" onCerrar={onCerrar}>
      <p>Panel</p>
      <button type="button" onClick={onCerrar}>
        Cerrar dentro
      </button>
    </Dialogo>
  );
}

/* Abre el diálogo desde un disparador real para poder comprobar el foco. */
function ConDisparador() {
  const [abierto, setAbierto] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setAbierto(true)}>
        Abrir
      </button>
      {abierto ? (
        <Dialogo etiqueta="Prueba" onCerrar={() => setAbierto(false)}>
          <button type="button" onClick={() => setAbierto(false)}>
            Cerrar dentro
          </button>
        </Dialogo>
      ) : null}
    </>
  );
}

describe("Dialogo", () => {
  test("se abre como modal nativo con nombre accesible", () => {
    render(<Ejemplo />);

    const dialogo = screen.getByRole("dialog", { name: "Prueba" });
    expect(dialogo.tagName).toBe("DIALOG");
    expect(dialogo.hasAttribute("open")).toBe(true);
  });

  test("Escape pide el cierre y deja que el consumidor anime la salida", () => {
    const onCerrar = vi.fn();
    render(<Ejemplo onCerrar={onCerrar} />);

    const evento = new Event("cancel", { cancelable: true, bubbles: true });
    fireEvent(screen.getByRole("dialog", { name: "Prueba" }), evento);

    expect(onCerrar).toHaveBeenCalledTimes(1);
    // El navegador no debe cerrar de inmediato: el desmontaje lo hace el
    // consumidor cuando termina su animación.
    expect(evento.defaultPrevented).toBe(true);
  });

  /* El fondo debe animarse en el `<dialog>`: si no, no hay `animationend`
   * propio y el consumidor queda esperando su respaldo de 700 ms (bug: el
   * fondo oscuro seguía visible al cancelar). jsdom no tiene `AnimationEvent`,
   * así que React no registra el evento y aquí solo se comprueban las clases. */
  test("anima el fondo en el propio diálogo, incluida la salida", () => {
    const { rerender } = render(
      <Dialogo etiqueta="Prueba" onCerrar={() => {}}>
        <p>Panel</p>
      </Dialogo>,
    );
    const dialogo = screen.getByRole("dialog", { name: "Prueba" });
    expect(dialogo.className).toContain("modal-fondo");

    rerender(
      <Dialogo etiqueta="Prueba" saliendo onCerrar={() => {}}>
        <p>Panel</p>
      </Dialogo>,
    );
    expect(dialogo.className).toContain("modal-fondo-salida");
  });

  test("cierra al tocar el fondo y no al tocar el panel", () => {
    const onCerrar = vi.fn();
    render(<Ejemplo onCerrar={onCerrar} />);

    fireEvent.click(screen.getByText("Panel"));
    expect(onCerrar).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("dialog", { name: "Prueba" }));
    expect(onCerrar).toHaveBeenCalledTimes(1);
  });

  test("devuelve el foco al disparador al cerrarse", () => {
    render(<ConDisparador />);

    const abrir = screen.getByRole("button", { name: "Abrir" });
    abrir.focus();
    fireEvent.click(abrir);
    expect(screen.getByRole("dialog", { name: "Prueba" })).toBeDefined();

    fireEvent.click(screen.getByRole("button", { name: "Cerrar dentro" }));

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(abrir);
  });
});
