import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import { datosVacios } from "./borradores";
import type { BorradorLocal } from "./borradores-local";

const mocks = vi.hoisted(() => ({
  guardar: vi.fn(),
  leer: vi.fn(),
  listar: vi.fn(),
  eliminar: vi.fn(),
  soporta: vi.fn(),
  sincronizar: vi.fn(),
  obtenerRemoto: vi.fn(),
  eliminarRemoto: vi.fn(),
}));

vi.mock("./borradores-local", () => ({
  soportaBorradoresLocales: () => mocks.soporta(),
  guardarBorradorLocal: (borrador: BorradorLocal) => mocks.guardar(borrador),
  leerBorradorLocal: (id: string) => mocks.leer(id),
  listarBorradoresLocales: () => mocks.listar(),
  eliminarBorradorLocal: (id: string) => mocks.eliminar(id),
}));

vi.mock("./borradores-cliente", () => {
  class BorradorEliminado extends Error {
    constructor() {
      super(
        "Este borrador ya no existe en el servidor: se eliminó o se reemplazó por el límite de 5.",
      );
      this.name = "BorradorEliminado";
    }
  }
  return {
    BorradorEliminado,
    sincronizarBorrador: (borrador: BorradorLocal) =>
      mocks.sincronizar(borrador),
    obtenerBorradorRemoto: (id: string) => mocks.obtenerRemoto(id),
    eliminarBorradorRemoto: (id: string) => mocks.eliminarRemoto(id),
  };
});

import { BorradorEliminado } from "./borradores-cliente";
import { useBorradorTicket } from "./borradores-autoguardado";

const DATOS = {
  ...datosVacios("NORMAL"),
  descripcion: "Fisuras en la calzada.",
};

function borradorLocal(parcial: Partial<BorradorLocal> = {}): BorradorLocal {
  return {
    id: "local-1",
    remoteId: "srv-1",
    version: 2,
    datos: DATOS,
    fotos: [],
    adjuntos: [],
    fotosQuitar: [],
    adjuntosQuitar: [],
    actualizadoEn: "2026-10-28T10:00:00.000Z",
    pendiente: false,
    eliminado: false,
    ...parcial,
  };
}

beforeEach(() => {
  Object.values(mocks).forEach((mock) => mock.mockReset());
  mocks.soporta.mockResolvedValue(true);
  mocks.leer.mockResolvedValue(null);
  mocks.guardar.mockResolvedValue(undefined);
  mocks.eliminar.mockResolvedValue(undefined);
  mocks.obtenerRemoto.mockResolvedValue(null);
  mocks.eliminarRemoto.mockResolvedValue(undefined);
  mocks.sincronizar.mockImplementation(async (borrador: BorradorLocal) => ({
    borrador: {
      ...borrador,
      remoteId: "srv-1",
      version: 1,
      pendiente: false,
    },
  }));
  vi.stubGlobal("indexedDB", {});
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("useBorradorTicket", () => {
  test("guarda localmente y sincroniza después de una pausa", async () => {
    renderHook(() =>
      useBorradorTicket({
        datos: DATOS,
        fotos: [],
        adjuntos: [],
        onCargar: vi.fn(),
        onSincronizado: vi.fn(),
      }),
    );

    await waitFor(() => expect(mocks.guardar).toHaveBeenCalled());
    await waitFor(() => expect(mocks.sincronizar).toHaveBeenCalled(), {
      timeout: 2000,
    });

    const guardado = mocks.guardar.mock.calls[0][0] as BorradorLocal;
    expect(guardado.datos.descripcion).toBe("Fisuras en la calzada.");
    expect(guardado.remoteId).toBeNull();
  });

  test("no guarda ni sincroniza un formulario sin cambios", async () => {
    const { rerender } = renderHook(
      ({ hayCambios }: { hayCambios: boolean }) =>
        useBorradorTicket({
          datos: DATOS,
          fotos: [],
          adjuntos: [],
          hayCambios,
          onCargar: vi.fn(),
          onSincronizado: vi.fn(),
        }),
      { initialProps: { hayCambios: false } },
    );

    expect(mocks.guardar).not.toHaveBeenCalled();
    expect(mocks.sincronizar).not.toHaveBeenCalled();

    rerender({ hayCambios: true });
    await waitFor(() => expect(mocks.guardar).toHaveBeenCalled());
    await waitFor(() => expect(mocks.sincronizar).toHaveBeenCalled(), {
      timeout: 2000,
    });
  });

  test("carga un borrador local existente sin volver a sincronizarlo", async () => {
    mocks.leer.mockResolvedValue(borradorLocal());
    const onCargar = vi.fn();

    const { result } = renderHook(() =>
      useBorradorTicket({
        borradorInicial: "local-1",
        datos: datosVacios(),
        fotos: [],
        adjuntos: [],
        onCargar,
        onSincronizado: vi.fn(),
      }),
    );

    await waitFor(() => expect(onCargar).toHaveBeenCalled());

    expect(result.current.cargando).toBe(false);
    expect(result.current.estado).toBe("sincronizado");
    expect(onCargar.mock.calls[0][0].datos.descripcion).toBe(
      "Fisuras en la calzada.",
    );
    expect(mocks.sincronizar).not.toHaveBeenCalled();
  });

  test("descartar elimina la copia remota y la local", async () => {
    mocks.leer.mockResolvedValue(borradorLocal());
    const { result } = renderHook(() =>
      useBorradorTicket({
        borradorInicial: "local-1",
        datos: datosVacios(),
        fotos: [],
        adjuntos: [],
        onCargar: vi.fn(),
        onSincronizado: vi.fn(),
      }),
    );

    await waitFor(() => expect(mocks.leer).toHaveBeenCalled());
    await act(async () => {
      await result.current.descartar();
    });

    expect(mocks.eliminarRemoto).toHaveBeenCalledWith("srv-1");
    expect(mocks.eliminar).toHaveBeenCalledWith("local-1");
    expect(result.current.estado).toBe("inactivo");
  });

  test("descarta un borrador que el servidor reemplazó por el límite", async () => {
    mocks.leer.mockResolvedValue(borradorLocal({ pendiente: true }));
    mocks.sincronizar.mockRejectedValue(new BorradorEliminado());

    const { result } = renderHook(() =>
      useBorradorTicket({
        borradorInicial: "local-1",
        datos: datosVacios(),
        fotos: [],
        adjuntos: [],
        onCargar: vi.fn(),
        onSincronizado: vi.fn(),
      }),
    );

    await waitFor(() => expect(mocks.eliminar).toHaveBeenCalledWith("local-1"));
    expect(result.current.error).toMatch(/límite/i);
    expect(result.current.estado).toBe("inactivo");
  });

  test("guardar ahora persiste aunque todavía no venza el autoguardado", async () => {
    const { result } = renderHook(() =>
      useBorradorTicket({
        datos: DATOS,
        fotos: [],
        adjuntos: [],
        onCargar: vi.fn(),
        onSincronizado: vi.fn(),
      }),
    );

    await act(async () => {
      await result.current.guardarAhora();
    });

    expect(mocks.guardar).toHaveBeenCalled();
    expect(mocks.sincronizar).toHaveBeenCalled();
    expect(result.current.estado).toBe("sincronizado");
  });
});
