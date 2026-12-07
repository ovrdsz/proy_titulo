import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";

const refresh = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));
import { EditarDatosContrato } from "./editar-datos-contrato";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  refresh.mockReset();
});

test("exige motivo al cambiar el monto y envía solo los cambios", async () => {
  const fetchMock = vi.fn().mockResolvedValue(Response.json({}));
  vi.stubGlobal("fetch", fetchMock);
  render(
    <EditarDatosContrato
      codigo="CT-UNO"
      idLicitacion="LIC-1"
      montoActual={1000000}
    />,
  );

  fireEvent.click(
    screen.getByRole("button", { name: "Editar datos del contrato CT-UNO" }),
  );
  fireEvent.change(screen.getByLabelText(/^Monto actualizado/), {
    target: { value: "1200000" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Guardar cambios" }));
  expect(screen.getByText("Indica el motivo del cambio de monto.")).toBeTruthy();
  expect(fetchMock).not.toHaveBeenCalled();

  fireEvent.change(
    screen.getByLabelText(/^Motivo del cambio de monto/),
    { target: { value: "Reajuste IPC" } },
  );
  fireEvent.click(screen.getByRole("button", { name: "Guardar cambios" }));

  expect(await screen.findByText("Los cambios se guardaron correctamente.")).toBeTruthy();
  expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({
    monto_actual: 1200000,
    motivo_monto: "Reajuste IPC",
  });
  expect(fetchMock.mock.calls[0][0]).toBe("/api/contratos/CT-UNO");
  expect(refresh).toHaveBeenCalledOnce();
});

test("permite actualizar solo el ID de licitación", async () => {
  const fetchMock = vi.fn().mockResolvedValue(Response.json({}));
  vi.stubGlobal("fetch", fetchMock);
  render(
    <EditarDatosContrato codigo="CT-DOS" idLicitacion="LIC-1" montoActual={null} />,
  );

  fireEvent.click(
    screen.getByRole("button", { name: "Editar datos del contrato CT-DOS" }),
  );
  fireEvent.change(screen.getByLabelText("ID de licitación"), {
    target: { value: "1050-12-LR26" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Guardar cambios" }));

  expect(await screen.findByText("Los cambios se guardaron correctamente.")).toBeTruthy();
  expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({
    id_licitacion: "1050-12-LR26",
  });
});
