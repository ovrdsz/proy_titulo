import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";

import { logout } from "@/lib/acciones";
import { VigilanteSesion } from "./vigilante-sesion";

vi.mock("@/lib/acciones", () => ({ logout: vi.fn() }));

const fetchMock = vi.fn();

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
  fetchMock.mockReset();
  vi.mocked(logout).mockClear();
});

describe("VigilanteSesion", () => {
  test("avisa y cierra sesión cuando otro dispositivo la reemplaza", async () => {
    vi.useFakeTimers();
    fetchMock.mockResolvedValue(
      Response.json({ error: "sesion-reemplazada" }, { status: 401 }),
    );
    try {
      render(<VigilanteSesion />);

      await act(async () => {
        await vi.advanceTimersByTimeAsync(7_000);
      });

      expect(
        screen.getByText("Se inició sesión en otro dispositivo"),
      ).toBeTruthy();

      fireEvent.click(screen.getByRole("button", { name: "Cerrar" }));
      await act(async () => {
        await vi.advanceTimersByTimeAsync(700);
      });
      expect(logout).toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });

  test("no muestra el aviso si la sesión solo expiró", async () => {
    vi.useFakeTimers();
    fetchMock.mockResolvedValue(
      Response.json({ error: "sesion-expirada" }, { status: 401 }),
    );
    try {
      render(<VigilanteSesion />);

      await act(async () => {
        await vi.advanceTimersByTimeAsync(7_000);
      });

      expect(
        screen.queryByText("Se inició sesión en otro dispositivo"),
      ).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });
});
