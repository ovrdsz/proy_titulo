import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import { datosVacios } from "@/lib/borradores";
import type { BorradorLocal } from "@/lib/borradores-local";
import { FormularioNuevoTicket } from "./formulario";

const mocks = vi.hoisted(() => ({
  leer: vi.fn(),
  guardar: vi.fn(),
  soporta: vi.fn(),
}));

vi.mock("@/lib/borradores-local", () => ({
  soportaBorradoresLocales: () => mocks.soporta(),
  guardarBorradorLocal: (borrador: BorradorLocal) => mocks.guardar(borrador),
  leerBorradorLocal: (id: string) => mocks.leer(id),
  listarBorradoresLocales: () => Promise.resolve([]),
  eliminarBorradorLocal: () => Promise.resolve(),
}));

vi.mock("@/lib/borradores-cliente", () => ({
  sincronizarBorrador: (borrador: BorradorLocal) =>
    Promise.resolve({ borrador: { ...borrador, pendiente: false } }),
  obtenerBorradorRemoto: () => Promise.resolve(null),
  eliminarBorradorRemoto: () => Promise.resolve(),
}));

function archivo(nombre: string): File {
  return new File(["foto"], nombre, { type: "image/jpeg" });
}

function borradorConFoto(): BorradorLocal {
  return {
    id: "local-1",
    remoteId: null,
    version: 0,
    datos: { ...datosVacios("NORMAL"), descripcion: "Fisuras en la calzada." },
    fotos: [
      {
        id: "foto-1",
        nombre: "existente.jpg",
        tamano: 1024,
        archivo: archivo("existente.jpg"),
      },
    ],
    adjuntos: [],
    fotosQuitar: [],
    adjuntosQuitar: [],
    actualizadoEn: "2026-11-11T10:00:00.000Z",
    pendiente: false,
    eliminado: false,
  };
}

beforeEach(() => {
  Object.values(mocks).forEach((mock) => mock.mockReset());
  mocks.soporta.mockResolvedValue(true);
  mocks.leer.mockResolvedValue(borradorConFoto());
  mocks.guardar.mockResolvedValue(undefined);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("FormularioNuevoTicket con borrador", () => {
  test("agregar una foto no reutiliza el id restaurado", async () => {
    const errorConsola = vi.spyOn(console, "error").mockImplementation(() => {});

    render(
      <FormularioNuevoTicket
        creador="Carolina Vega"
        contratos={[]}
        empresas={[]}
        supervisores={[]}
        areas={["Obras Municipales"]}
        prioridades={[{ codigo: "NORMAL", nombre: "Normal", dias_habiles: 5 }]}
        borradorInicial="local-1"
      />,
    );

    await screen.findByRole("img", { name: "existente.jpg" });
    fireEvent.change(screen.getByLabelText(/Tomar foto/), {
      target: { files: [archivo("nueva.jpg")] },
    });
    await screen.findByRole("img", { name: "nueva.jpg" });

    expect(errorConsola.mock.calls.flat().join(" ")).not.toMatch(/same key/i);
  });
});
