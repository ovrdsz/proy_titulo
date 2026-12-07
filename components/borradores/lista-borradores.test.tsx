import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";

import { datosVacios, type BorradorDTO } from "@/lib/borradores";
import type { BorradorLocal } from "@/lib/borradores-local";

const listarLocales = vi.fn();
const listarRemotos = vi.fn();
const eliminarLocal = vi.fn();
const eliminarRemoto = vi.fn();
const guardarLocal = vi.fn();
const sincronizar = vi.fn();

vi.mock("@/lib/borradores-local", () => ({
  listarBorradoresLocales: () => listarLocales(),
  eliminarBorradorLocal: (id: string) => eliminarLocal(id),
  guardarBorradorLocal: (borrador: BorradorLocal) => guardarLocal(borrador),
}));

vi.mock("@/lib/borradores-cliente", () => {
  class BorradorEliminado extends Error {}
  return {
    BorradorEliminado,
    listarBorradoresRemotos: () => listarRemotos(),
    eliminarBorradorRemoto: (id: string) => eliminarRemoto(id),
    sincronizarBorrador: (borrador: BorradorLocal) => sincronizar(borrador),
  };
});

import { BorradorEliminado } from "@/lib/borradores-cliente";
import { ListaBorradores } from "./lista-borradores";

function local(parcial: Partial<BorradorLocal> = {}): BorradorLocal {
  return {
    id: "local-1",
    remoteId: "srv-1",
    version: 1,
    datos: {
      ...datosVacios("NORMAL"),
      empresaRut: "76.123.456-0",
      descripcion: "Fisuras en la calzada.",
    },
    fotos: [],
    adjuntos: [],
    fotosQuitar: [],
    adjuntosQuitar: [],
    actualizadoEn: "2026-10-28T10:00:00.000Z",
    pendiente: true,
    eliminado: false,
    ...parcial,
  };
}

function remoto(parcial: Partial<BorradorDTO> = {}): BorradorDTO {
  return {
    id: "srv-2",
    datos: {
      ...datosVacios("NORMAL"),
      descripcion: "Luminarias apagadas.",
    },
    version: 1,
    fecha_actualizacion: "2026-10-27T10:00:00.000Z",
    fotos: [],
    adjuntos: [],
    ...parcial,
  };
}

beforeEach(() => {
  listarLocales.mockReset();
  listarRemotos.mockReset();
  eliminarLocal.mockReset();
  eliminarRemoto.mockReset();
  guardarLocal.mockReset();
  sincronizar.mockReset();
  listarRemotos.mockResolvedValue([remoto({ id: "srv-1" })]);
  sincronizar.mockImplementation(async (borrador: BorradorLocal) => ({
    borrador: { ...borrador, pendiente: false },
  }));
});

describe("ListaBorradores", () => {
  test("muestra borradores locales y remotos sin duplicar por id remoto", async () => {
    listarLocales.mockResolvedValue([local()]);
    listarRemotos.mockResolvedValue([
      remoto({ id: "srv-1", datos: local().datos }),
      remoto(),
    ]);

    render(<ListaBorradores />);

    expect(await screen.findByText("Fisuras en la calzada.")).toBeDefined();
    expect(await screen.findByText("Luminarias apagadas.")).toBeDefined();
    expect(screen.getAllByRole("link", { name: /reanudar/i })).toHaveLength(2);
    expect(screen.getAllByText(/sincronizado/i)).not.toHaveLength(0);
    expect(
      screen
        .getAllByRole("link", { name: /reanudar/i })[0]
        .getAttribute("href"),
    ).toBe("/tickets/nuevo?borrador=local-1");
  });

  test("muestra el estado vacío", async () => {
    listarLocales.mockResolvedValue([]);
    listarRemotos.mockResolvedValue([]);

    render(<ListaBorradores />);

    expect(await screen.findByText(/no hay borradores guardados/i)).toBeDefined();
  });

  test("al no poder consultar el servidor mantiene los locales", async () => {
    listarLocales.mockResolvedValue([local()]);
    listarRemotos.mockRejectedValue(new Error("sin conexión"));
    sincronizar.mockRejectedValue(new Error("sin conexión"));

    render(<ListaBorradores />);

    expect(await screen.findByText(/sin conexión/i)).toBeDefined();
    expect(screen.getByText("Fisuras en la calzada.")).toBeDefined();
    expect(screen.getByText(/sin sincronizar/i)).toBeDefined();
  });

  test("el título de la tarjeta abre el borrador", async () => {
    listarLocales.mockResolvedValue([local()]);

    render(<ListaBorradores />);

    const enlace = await screen.findByRole("link", {
      name: "Fisuras en la calzada.",
    });
    expect(enlace.getAttribute("href")).toBe(
      "/tickets/nuevo?borrador=local-1",
    );
  });

  test("resume adjuntos vacíos en una sola línea", async () => {
    listarLocales.mockResolvedValue([local()]);

    render(<ListaBorradores />);

    expect(await screen.findByText("Sin fotos ni antecedentes")).toBeDefined();
    expect(screen.queryByText("0 fotos")).toBeNull();
  });

  test("pide confirmación y cancela sin eliminar", async () => {
    listarLocales.mockResolvedValue([local()]);

    render(<ListaBorradores />);

    fireEvent.click(await screen.findByRole("button", { name: "Eliminar" }));

    const dialogo = screen.getByRole("dialog", { name: "Eliminar borrador" });
    fireEvent.click(within(dialogo).getByRole("button", { name: "Cancelar" }));

    expect(eliminarRemoto).not.toHaveBeenCalled();
    expect(eliminarLocal).not.toHaveBeenCalled();
  });

  test("elimina tras confirmar y muestra el resultado", async () => {
    listarLocales.mockResolvedValue([local()]);

    render(<ListaBorradores />);

    fireEvent.click(await screen.findByRole("button", { name: "Eliminar" }));
    fireEvent.click(
      within(
        screen.getByRole("dialog", { name: "Eliminar borrador" }),
      ).getByRole("button", { name: "Eliminar" }),
    );

    expect(
      await screen.findByRole("heading", { name: "Borrador eliminado" }),
    ).toBeDefined();
    expect(eliminarRemoto).toHaveBeenCalledWith("srv-1");
    expect(eliminarLocal).toHaveBeenCalledWith("local-1");
    expect(screen.queryByText("Fisuras en la calzada.")).toBeNull();
  });

  test("olvida un borrador que el servidor reemplazó por el límite", async () => {
    listarLocales.mockResolvedValue([local({ pendiente: true })]);
    listarRemotos.mockResolvedValue([]);
    sincronizar.mockRejectedValue(new BorradorEliminado());

    render(<ListaBorradores />);

    expect(
      await screen.findByText(/no hay borradores guardados/i),
    ).toBeDefined();
    expect(eliminarLocal).toHaveBeenCalledWith("local-1");
  });

  test("quita la copia local de un borrador que ya no está en el servidor", async () => {
    listarLocales.mockResolvedValue([
      local({ id: "local-1", remoteId: "srv-1", pendiente: false }),
      local({
        id: "local-2",
        remoteId: "srv-2",
        pendiente: false,
        datos: {
          ...datosVacios("NORMAL"),
          descripcion: "Borrador reemplazado.",
        },
      }),
    ]);
    listarRemotos.mockResolvedValue([remoto({ id: "srv-1" })]);

    render(<ListaBorradores />);

    expect(await screen.findByText("Fisuras en la calzada.")).toBeDefined();
    expect(screen.queryByText("Borrador reemplazado.")).toBeNull();
    expect(eliminarLocal).toHaveBeenCalledWith("local-2");
  });

  test("sin conexión quita el borrador y avisa que se reintentará", async () => {
    listarLocales.mockResolvedValue([local()]);
    eliminarRemoto.mockRejectedValue(new Error("sin conexión"));

    render(<ListaBorradores />);

    fireEvent.click(await screen.findByRole("button", { name: "Eliminar" }));
    fireEvent.click(
      within(
        screen.getByRole("dialog", { name: "Eliminar borrador" }),
      ).getByRole("button", { name: "Eliminar" }),
    );

    expect(
      await screen.findByText(/no se pudo eliminar en el servidor/i),
    ).toBeDefined();
    expect(guardarLocal).toHaveBeenCalledWith(
      expect.objectContaining({ eliminado: true }),
    );
    expect(eliminarLocal).not.toHaveBeenCalled();
  });
});
