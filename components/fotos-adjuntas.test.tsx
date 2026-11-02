import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, test } from "vitest";

import { CuadriculaFotos, useFotosAdjuntas } from "./fotos-adjuntas";

function archivo(nombre: string): File {
  return new File(["contenido"], nombre, { type: "image/jpeg" });
}

/* Arnés mínimo: expone el hook igual que lo usan los formularios. */
function Arnes() {
  const { fotos, erroresFotos, marcarErroresFotos, agregar, quitar } =
    useFotosAdjuntas();

  return (
    <div>
      <input
        type="file"
        aria-label="Adjuntar fotografías"
        multiple
        onChange={agregar}
      />
      <button
        type="button"
        onClick={() =>
          marcarErroresFotos({
            porId: Object.fromEntries(
              fotos.map((foto) => [foto.id, `«${foto.nombre}»: rechazada`]),
            ),
          })
        }
      >
        marcar
      </button>
      <CuadriculaFotos fotos={fotos} onQuitar={quitar} errores={erroresFotos} />
    </div>
  );
}

function adjuntar(nombre: string) {
  fireEvent.change(screen.getByLabelText("Adjuntar fotografías"), {
    target: { files: [archivo(nombre)] },
  });
}

describe("useFotosAdjuntas y CuadriculaFotos", () => {
  test("marca la miniatura con el mensaje recibido", async () => {
    render(<Arnes />);

    adjuntar("foto.jpg");
    const imagen = await screen.findByRole("img", { name: "foto.jpg" });
    fireEvent.click(screen.getByRole("button", { name: /marcar/i }));

    expect(imagen.parentElement?.getAttribute("aria-invalid")).toBe("true");
    expect(screen.getByText("«foto.jpg»: rechazada")).toBeDefined();
  });

  test("quitar una foto elimina su marca", async () => {
    render(<Arnes />);

    adjuntar("foto.jpg");
    await screen.findByRole("img", { name: "foto.jpg" });
    fireEvent.click(screen.getByRole("button", { name: /marcar/i }));
    expect(screen.getByText("«foto.jpg»: rechazada")).toBeDefined();

    fireEvent.click(screen.getByRole("button", { name: /quitar foto.jpg/i }));

    expect(screen.queryByRole("img", { name: "foto.jpg" })).toBeNull();
    expect(screen.queryByText("«foto.jpg»: rechazada")).toBeNull();
  });

  test("agregar una foto limpia las marcas anteriores", async () => {
    render(<Arnes />);

    adjuntar("primera.jpg");
    const primera = await screen.findByRole("img", { name: "primera.jpg" });
    fireEvent.click(screen.getByRole("button", { name: /marcar/i }));
    expect(primera.parentElement?.getAttribute("aria-invalid")).toBe("true");

    adjuntar("segunda.jpg");
    await screen.findByRole("img", { name: "segunda.jpg" });

    expect(primera.parentElement?.getAttribute("aria-invalid")).toBeNull();
    expect(screen.queryByText("«primera.jpg»: rechazada")).toBeNull();
  });
});
