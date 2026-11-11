import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";

const refresh = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));
import { ProrrogaContrato } from "./prorroga-contrato";

afterEach(() => { cleanup(); vi.unstubAllGlobals(); refresh.mockReset(); });

test("abre y cierra el diálogo sin enviar cambios", () => {
  render(<ProrrogaContrato codigo="CT-UNO" fechaActual="2026-12-31" />);
  fireEvent.click(screen.getByRole("button", { name: "Prorrogar contrato CT-UNO" }));
  expect(screen.getByRole("dialog", { name: "Prorrogar contrato CT-UNO" })).toBeDefined();
  expect(screen.getByText("Término actual: 31-12-2026")).toBeDefined();
  fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
  expect(screen.queryByRole("dialog")).toBeNull();
});

test("guarda únicamente la nueva fecha y actualiza el contrato", async () => {
  const fetchMock = vi.fn().mockResolvedValue(Response.json({}));
  vi.stubGlobal("fetch", fetchMock);
  render(<ProrrogaContrato codigo="CT-UNO" fechaActual="2026-12-31" />);
  fireEvent.click(screen.getByRole("button", { name: "Prorrogar contrato CT-UNO" }));
  fireEvent.change(screen.getByLabelText(/Nueva fecha/), { target: { value: "2027-01-31" } });
  fireEvent.click(screen.getByRole("button", { name: "Guardar prórroga" }));
  expect(await screen.findByRole("dialog", { name: "Fecha de término actualizada" })).toBeDefined();
  expect(screen.getByText("La prórroga del contrato se guardó correctamente.")).toBeDefined();
  expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ fecha_termino: "2027-01-31" });
  expect(fetchMock.mock.calls[0][0]).toBe("/api/contratos/CT-UNO");
  expect(refresh).toHaveBeenCalledOnce();
});

test("exige una extensión y muestra un solapamiento rechazado por el backend", async () => {
  const fetchMock = vi.fn().mockResolvedValue(Response.json({ fecha_termino: ["Las fechas se superponen."] }, { status: 400 }));
  vi.stubGlobal("fetch", fetchMock);
  render(<ProrrogaContrato codigo="CT-UNO" fechaActual="2026-12-31" />);
  fireEvent.click(screen.getByRole("button", { name: "Prorrogar contrato CT-UNO" }));
  const fecha = screen.getByLabelText(/Nueva fecha/);
  fireEvent.change(fecha, { target: { value: "2026-12-31" } });
  fireEvent.click(screen.getByRole("button", { name: "Guardar prórroga" }));
  expect(screen.getByText(/Selecciona una fecha posterior/)).toBeDefined();
  expect(fetchMock).not.toHaveBeenCalled();
  fireEvent.change(fecha, { target: { value: "2027-01-31" } });
  fireEvent.click(screen.getByRole("button", { name: "Guardar prórroga" }));
  expect(await screen.findByText("Las fechas se superponen.")).toBeDefined();
  expect(refresh).not.toHaveBeenCalled();
});
