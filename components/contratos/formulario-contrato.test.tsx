import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn(), push: vi.fn() }) }));
import { FormularioContrato } from "./formulario-contrato";
afterEach(cleanup);

test("muestra el equipo completo y permite registrar un contrato sin equipo", () => {
  const empresa = { rut: "76123456-7", nombre: "Empresa" };
  const props = { empresas: [empresa], supervisores: [
    { id: 1, nombre: "Supervisor Uno", rut: null, empresa_rut: empresa.rut },
    { id: 2, nombre: "Supervisor Dos", rut: null, empresa_rut: empresa.rut },
  ] };
  const { rerender } = render(<FormularioContrato {...props} />);
  fireEvent.click(screen.getByLabelText(/^Empresa/));
  fireEvent.click(
    screen.getByRole("option", { name: `${empresa.rut} · ${empresa.nombre}` }),
  );
  expect(screen.getByText("Supervisor Uno")).toBeDefined();
  expect(screen.getByText("Supervisor Dos")).toBeDefined();
  expect(screen.queryByLabelText(/Supervisor asignado/)).toBeNull();
  rerender(<FormularioContrato {...props} supervisores={[]} />);
  expect(screen.getByText(/Puedes registrar el contrato/)).toBeDefined();
  expect((document.querySelector('button[type="submit"]') as HTMLButtonElement).disabled).toBe(false);
});
