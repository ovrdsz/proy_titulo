import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

const refresh = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh }),
}));

import { PanelAdmin } from "./panel-admin";
import type { DatosAdmin } from "@/lib/admin";

const EMPRESA = {
  rut: "76.123.456-0",
  nombre: "Constructora Los Andes SpA",
  activo: true,
};

const DATOS: DatosAdmin = {
  areas: [{ id: 1, nombre: "Obras Municipales", activa: true }],
  prioridades: [
    { id: 1, codigo: "NORMAL", nombre: "Normal", dias_habiles: 5, activa: true },
  ],
  feriados: [
    {
      id: 1,
      fecha: "2026-12-25",
      nombre: "Navidad",
      activo: true,
      irrenunciable: true,
    },
    {
      id: 2,
      fecha: "2027-01-01",
      nombre: "Año Nuevo",
      activo: true,
      irrenunciable: true,
    },
    {
      id: 3,
      fecha: "2027-05-01",
      nombre: "Día Nacional del Trabajo",
      activo: true,
      irrenunciable: true,
    },
    {
      id: 4,
      fecha: "2027-09-18",
      nombre: "Independencia Nacional",
      activo: true,
      irrenunciable: true,
    },
    {
      id: 5,
      fecha: "2027-10-05",
      nombre: "Feriado local",
      activo: true,
      irrenunciable: false,
    },
  ],
  destinatarios: [
    { id: 1, nombre: "Director", correo: "director@muni.cl", activo: true },
  ],
  empresas: [EMPRESA],
  usuarios: [
    {
      id: 1,
      nombre: "Carolina Vega",
      correo: "carolina@muni.cl",
      rut: "12.345.678-5",
      rol: "MUNICIPAL",
      cargo: "INSPECTOR",
      empresa: null,
      area_id: 1,
      area: { id: 1, nombre: "Obras Municipales", activa: true },
      is_active: true,
    },
    {
      id: 2,
      nombre: "Patricia Muñoz",
      correo: "patricia@losandes.cl",
      rut: "9.876.543-3",
      rol: "EMPRESA",
      cargo: "",
      empresa: EMPRESA,
      area_id: null,
      area: null,
      is_active: true,
    },
  ],
};

const fetchMock = vi.fn<
  (ruta: string, init?: RequestInit) => Promise<Response>
>();

function respuestaBackend(status: number, cuerpo: unknown) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => cuerpo,
  } as Response;
}

function renderPanel() {
  return render(<PanelAdmin datos={DATOS} hoy="2026-10-25" />);
}

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
  fetchMock.mockReset();
  fetchMock.mockImplementation(async (ruta: string) =>
    ruta === "/api/configuracion"
      ? respuestaBackend(200, { permitir_modificar_fecha: false })
      : respuestaBackend(201, {}),
  );
  refresh.mockReset();
});

function llamada(ruta: string, metodo: string) {
  return fetchMock.mock.calls.find(
    ([url, init]) => url === ruta && init?.method === metodo,
  );
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("PanelAdmin", () => {
  test("muestra los catálogos reales y separa usuarios de supervisores", () => {
    renderPanel();

    const areas = document.getElementById("areas") as HTMLElement;
    expect(within(areas).getByText("Obras Municipales")).toBeDefined();
    expect(screen.getByText("Carolina Vega")).toBeDefined();
    expect(screen.getByText("Patricia Muñoz")).toBeDefined();
    expect(screen.getByText("Navidad")).toBeDefined();
    expect(screen.getByText("director@muni.cl")).toBeDefined();
  });

  test("crea un área en el catálogo", async () => {
    renderPanel();

    fireEvent.click(screen.getByRole("button", { name: /nueva área/i }));
    fireEvent.change(screen.getByLabelText(/^Nombre/), {
      target: { value: "Jurídico" },
    });
    fireEvent.click(screen.getByRole("button", { name: /^guardar$/i }));

    await vi.waitFor(() => expect(llamada("/api/admin/areas", "POST")).toBeTruthy());
    const [, init] = llamada("/api/admin/areas", "POST")!;
    expect(JSON.parse(String(init?.body))).toEqual({
      nombre: "Jurídico",
      activa: true,
    });
    expect(await screen.findByText("Registro creado")).toBeDefined();
    await vi.waitFor(() => expect(refresh).toHaveBeenCalled());
  });

  test("crea una empresa con el campo activo del backend", async () => {
    renderPanel();

    fireEvent.click(screen.getByRole("button", { name: /nueva empresa/i }));
    fireEvent.change(screen.getByLabelText(/^RUT/), {
      target: { value: "12.345.678-5" },
    });
    fireEvent.change(screen.getByLabelText(/^Nombre/), {
      target: { value: "Empresa Nueva SpA" },
    });
    fireEvent.click(screen.getByRole("button", { name: /^guardar$/i }));

    await vi.waitFor(() =>
      expect(llamada("/api/admin/empresas", "POST")).toBeTruthy(),
    );
    const [, init] = llamada("/api/admin/empresas", "POST")!;
    expect(JSON.parse(String(init?.body))).toEqual({
      rut: "12.345.678-5",
      nombre: "Empresa Nueva SpA",
      activo: true,
    });
  });

  test("edita el área existente con PATCH", async () => {
    renderPanel();

    fireEvent.click(screen.getAllByRole("button", { name: /editar/i })[3]);
    fireEvent.change(screen.getByLabelText(/^Nombre/), {
      target: { value: "Obras Públicas" },
    });
    fireEvent.click(screen.getByRole("button", { name: /^guardar$/i }));

    await vi.waitFor(() =>
      expect(llamada("/api/admin/areas/1", "PATCH")).toBeTruthy(),
    );
    expect(await screen.findByText("Cambios guardados")).toBeDefined();
  });

  test("muestra 4 feriados y permite cargar y ocultar el resto", () => {
    vi.useFakeTimers();
    renderPanel();
    const seccion = document.getElementById("feriados") as HTMLElement;

    expect(within(seccion).getAllByRole("switch")).toHaveLength(4);
    expect(within(seccion).getByText("25-12-2026")).toBeTruthy();

    fireEvent.click(
      within(seccion).getByRole("button", { name: /cargar más/i }),
    );

    expect(within(seccion).getAllByRole("switch")).toHaveLength(5);
    expect(document.querySelector(".form-admin-entrada")).not.toBeNull();

    fireEvent.click(
      within(seccion).getByRole("button", { name: /ocultar/i }),
    );

    expect(document.querySelector(".form-admin-salida")).not.toBeNull();

    act(() => {
      vi.advanceTimersByTime(400);
    });

    expect(within(seccion).getAllByRole("switch")).toHaveLength(4);
  });

  test("desactiva un feriado con PATCH", async () => {
    renderPanel();

    fireEvent.click(
      screen.getByRole("button", { name: /cargar más/i }),
    );
    fireEvent.click(
      screen.getByRole("switch", { name: /activo 2027-10-05/i }),
    );

    await vi.waitFor(() =>
      expect(llamada("/api/admin/feriados/5", "PATCH")).toBeTruthy(),
    );
    const [, init] = llamada("/api/admin/feriados/5", "PATCH")!;
    expect(JSON.parse(String(init?.body))).toEqual({ activo: false });
  });

  test("no permite desactivar un feriado irrenunciable", () => {
    renderPanel();

    const interruptor = screen.getByRole("switch", {
      name: /activo 2026-12-25/i,
    }) as HTMLButtonElement;

    expect(interruptor.disabled).toBe(true);
  });

  test("borra un feriado tras confirmar en el modal", async () => {
    renderPanel();
    const seccion = document.getElementById("feriados") as HTMLElement;

    fireEvent.click(
      within(seccion).getByRole("button", { name: /cargar más/i }),
    );
    fireEvent.click(
      within(seccion).getAllByRole("button", { name: /eliminar/i })[4],
    );
    fireEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: /^eliminar$/i,
      }),
    );

    await vi.waitFor(() =>
      expect(llamada("/api/admin/feriados/5", "DELETE")).toBeTruthy(),
    );
  });

  test("borra un área tras confirmar en el modal", async () => {
    renderPanel();
    const seccion = document.getElementById("areas") as HTMLElement;

    fireEvent.click(
      within(seccion).getByRole("button", { name: /eliminar/i }),
    );
    fireEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: /^eliminar$/i,
      }),
    );

    await vi.waitFor(() =>
      expect(llamada("/api/admin/areas/1", "DELETE")).toBeTruthy(),
    );
    expect(await screen.findByText("Registro eliminado")).toBeDefined();
    expect(refresh).toHaveBeenCalled();
  });

  test("cancelar no envía el borrado", () => {
    renderPanel();
    const seccion = document.getElementById("areas") as HTMLElement;

    fireEvent.click(
      within(seccion).getByRole("button", { name: /eliminar/i }),
    );
    fireEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: /cancelar/i,
      }),
    );

    expect(llamada("/api/admin/areas/1", "DELETE")).toBeUndefined();
  });

  test("muestra la cruz con el motivo cuando el registro está en uso", async () => {
    fetchMock.mockImplementation(async (ruta: string, init?: RequestInit) =>
      init?.method === "DELETE"
        ? respuestaBackend(409, {
            detail: "No se puede eliminar: hay tickets asociados a esta área.",
          })
        : respuestaBackend(200, { permitir_modificar_fecha: false }),
    );
    renderPanel();
    const seccion = document.getElementById("areas") as HTMLElement;

    fireEvent.click(
      within(seccion).getByRole("button", { name: /eliminar/i }),
    );
    fireEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: /^eliminar$/i,
      }),
    );

    expect(await screen.findByText("No se puede eliminar")).toBeDefined();
    expect(
      screen.getByText(
        "No se puede eliminar: hay tickets asociados a esta área.",
      ),
    ).toBeDefined();
  });

  test("crea un feriado irrenunciable", async () => {
    renderPanel();

    fireEvent.click(screen.getByRole("button", { name: /nuevo feriado/i }));
    fireEvent.change(screen.getByLabelText(/^Fecha/), {
      target: { value: "2027-10-31" },
    });
    fireEvent.change(screen.getByLabelText(/^Descripción/), {
      target: { value: "Iglesias Evangélicas" },
    });
    fireEvent.click(screen.getByLabelText(/^Irrenunciable/));
    fireEvent.click(screen.getByRole("button", { name: /^guardar$/i }));

    await vi.waitFor(() =>
      expect(llamada("/api/admin/feriados", "POST")).toBeTruthy(),
    );
    const [, init] = llamada("/api/admin/feriados", "POST")!;
    expect(JSON.parse(String(init?.body))).toEqual({
      fecha: "2027-10-31",
      nombre: "Iglesias Evangélicas",
      irrenunciable: true,
    });
  });

  test("crea un supervisor con empresa y contraseña inicial", async () => {
    renderPanel();

    fireEvent.click(
      screen.getByRole("button", { name: /nuevo supervisor/i }),
    );
    expect(screen.queryByLabelText(/^Área municipal/)).toBeNull();
    fireEvent.change(screen.getByLabelText(/^Nombre/), {
      target: { value: "Carlos Herrera" },
    });
    fireEvent.change(screen.getByLabelText(/^Correo/), {
      target: { value: "carlos@empresa.cl" },
    });
    fireEvent.change(screen.getByLabelText(/^RUT/), {
      target: { value: "9.123.456-4" },
    });
    fireEvent.change(screen.getByLabelText(/^Empresa/), {
      target: { value: EMPRESA.rut },
    });
    fireEvent.change(screen.getByLabelText(/^Contraseña inicial/), {
      target: { value: "password123" },
    });
    fireEvent.click(screen.getByRole("button", { name: /^guardar$/i }));

    await vi.waitFor(() =>
      expect(llamada("/api/admin/usuarios", "POST")).toBeTruthy(),
    );
    const [, init] = llamada("/api/admin/usuarios", "POST")!;
    expect(JSON.parse(String(init?.body))).not.toHaveProperty("area_id");
    expect(JSON.parse(String(init?.body))).toMatchObject({
      nombre: "Carlos Herrera",
      correo: "carlos@empresa.cl",
      rut: "9.123.456-4",
      empresa_rut: EMPRESA.rut,
      password: "password123",
      rol: "EMPRESA",
      is_active: true,
    });
    expect(await screen.findByText("Registro creado")).toBeDefined();
  });

  test("crea un usuario municipal con su área", async () => {
    renderPanel();
    fireEvent.click(screen.getByRole("button", { name: /nuevo usuario/i }));
    fireEvent.change(screen.getByLabelText(/^Nombre/), {
      target: { value: "Inspectora nueva" },
    });
    fireEvent.change(screen.getByLabelText(/^Correo/), {
      target: { value: "nueva@muni.cl" },
    });
    fireEvent.change(screen.getByLabelText(/^Área municipal/), {
      target: { value: "1" },
    });
    fireEvent.change(screen.getByLabelText(/^Contraseña inicial/), {
      target: { value: "password123" },
    });
    fireEvent.click(screen.getByRole("button", { name: /^guardar$/i }));

    await vi.waitFor(() => expect(llamada("/api/admin/usuarios", "POST")).toBeTruthy());
    const [, init] = llamada("/api/admin/usuarios", "POST")!;
    expect(JSON.parse(String(init?.body))).toMatchObject({
      rol: "MUNICIPAL", cargo: "INSPECTOR", area_id: "1",
    });
  });

  test.each(["INSPECTOR", "DIRECTOR"])("exige área para %s", (cargo) => {
    renderPanel();
    fireEvent.click(screen.getByRole("button", { name: /nuevo usuario/i }));
    fireEvent.change(screen.getByLabelText(/^Nombre/), {
      target: { value: "Municipal" },
    });
    fireEvent.change(screen.getByLabelText(/^Correo/), {
      target: { value: "nuevo@muni.cl" },
    });
    fireEvent.change(screen.getByLabelText(/^Cargo/), { target: { value: cargo } });
    fireEvent.change(screen.getByLabelText(/^Contraseña inicial/), {
      target: { value: "password123" },
    });
    fireEvent.click(screen.getByRole("button", { name: /^guardar$/i }));

    expect(screen.getByText("Este campo es obligatorio.")).toBeDefined();
    expect(llamada("/api/admin/usuarios", "POST")).toBeUndefined();
  });

  test("permite crear un administrador sin área", async () => {
    renderPanel();
    fireEvent.click(screen.getByRole("button", { name: /nuevo usuario/i }));
    fireEvent.change(screen.getByLabelText(/^Nombre/), {
      target: { value: "Administrador" },
    });
    fireEvent.change(screen.getByLabelText(/^Correo/), {
      target: { value: "admin@muni.cl" },
    });
    fireEvent.change(screen.getByLabelText(/^Cargo/), { target: { value: "ADMINISTRADOR" } });
    fireEvent.change(screen.getByLabelText(/^Contraseña inicial/), {
      target: { value: "password123" },
    });
    fireEvent.click(screen.getByRole("button", { name: /^guardar$/i }));

    await vi.waitFor(() => expect(llamada("/api/admin/usuarios", "POST")).toBeTruthy());
    const [, init] = llamada("/api/admin/usuarios", "POST")!;
    expect(JSON.parse(String(init?.body))).toMatchObject({
      cargo: "ADMINISTRADOR", area_id: null,
    });
  });

  test("identifica cuentas pendientes y permite asignarles un área", async () => {
    render(<PanelAdmin datos={{
      ...DATOS,
      usuarios: [{ ...DATOS.usuarios[0], area_id: null, area: null }, DATOS.usuarios[1]],
    }} hoy="2026-11-10" />);
    expect(screen.getByText(/1 usuario municipal pendiente/)).toBeDefined();
    expect(screen.getByText("Sin área asignada")).toBeDefined();
    fireEvent.click(screen.getByRole("button", { name: "Editar Usuarios internos" }));
    fireEvent.change(screen.getByLabelText(/^Área municipal/), { target: { value: "1" } });
    fireEvent.click(screen.getByRole("button", { name: /^guardar$/i }));

    await vi.waitFor(() => expect(llamada("/api/admin/usuarios/1", "PATCH")).toBeTruthy());
    const [, init] = llamada("/api/admin/usuarios/1", "PATCH")!;
    expect(JSON.parse(String(init?.body))).toMatchObject({ area_id: "1" });
    expect(JSON.parse(String(init?.body))).not.toHaveProperty("password");
  });

  test("muestra el área actual al editar y señala las áreas inactivas", () => {
    render(<PanelAdmin datos={{
      ...DATOS,
      usuarios: [{
        ...DATOS.usuarios[0], area_id: 2,
        area: { id: 2, nombre: "Unidad antigua", activa: false },
      }],
    }} hoy="2026-11-10" />);
    expect(screen.getByText(/1 usuario municipal pendiente/)).toBeDefined();
    fireEvent.click(screen.getByRole("button", { name: "Editar Usuarios internos" }));

    expect((screen.getByLabelText(/^Área municipal/) as HTMLSelectElement).value).toBe("2");
    const opcion = screen.getByRole("option", { name: "Unidad antigua (inactiva)" }) as HTMLOptionElement;
    expect(opcion.disabled).toBe(true);
    expect(screen.getByRole("option", { name: "Obras Municipales" })).toBeDefined();
  });

  test("anima el cierre y desmonta el formulario al terminar", () => {
    vi.useFakeTimers();
    const { container } = renderPanel();

    fireEvent.click(screen.getByRole("button", { name: /nuevo usuario/i }));
    fireEvent.click(screen.getByRole("button", { name: /cerrar formulario/i }));

    expect(container.querySelector(".form-admin-salida")).not.toBeNull();
    expect(screen.getByLabelText(/^Nombre/)).toBeDefined();

    act(() => {
      vi.advanceTimersByTime(400);
    });

    expect(screen.queryByLabelText(/^Nombre/)).toBeNull();
  });

  test("formatea el RUT mientras se escribe", () => {
    renderPanel();

    fireEvent.click(screen.getByRole("button", { name: /nuevo supervisor/i }));
    const rut = screen.getByLabelText(/^RUT/) as HTMLInputElement;
    fireEvent.change(rut, { target: { value: "8765432k" } });

    expect(rut.value).toBe("8.765.432-K");
  });

  test("bloquea el envío con un RUT inválido", async () => {
    renderPanel();

    fireEvent.click(screen.getByRole("button", { name: /nuevo supervisor/i }));
    fireEvent.change(screen.getByLabelText(/^Nombre/), {
      target: { value: "Carlos Herrera" },
    });
    fireEvent.change(screen.getByLabelText(/^Correo/), {
      target: { value: "carlos@empresa.cl" },
    });
    fireEvent.change(screen.getByLabelText(/^RUT/), {
      target: { value: "91234567" },
    });
    fireEvent.change(screen.getByLabelText(/^Empresa/), {
      target: { value: EMPRESA.rut },
    });
    fireEvent.change(screen.getByLabelText(/^Contraseña inicial/), {
      target: { value: "password123" },
    });
    fireEvent.click(screen.getByRole("button", { name: /^guardar$/i }));

    expect(await screen.findByText("RUT inválido.")).toBeDefined();
    expect(llamada("/api/admin/usuarios", "POST")).toBeUndefined();
  });

  test("muestra el error del backend en el campo correspondiente", async () => {
    fetchMock.mockImplementation(async (ruta: string) =>
      ruta === "/api/configuracion"
        ? respuestaBackend(200, { permitir_modificar_fecha: false })
        : respuestaBackend(400, {
            nombre: ["Ya existe un área con ese nombre."],
          }),
    );
    renderPanel();

    fireEvent.click(screen.getByRole("button", { name: /nueva área/i }));
    fireEvent.change(screen.getByLabelText(/^Nombre/), {
      target: { value: "Obras Municipales" },
    });
    fireEvent.click(screen.getByRole("button", { name: /^guardar$/i }));

    expect(
      await screen.findByText("Ya existe un área con ese nombre."),
    ).toBeDefined();
    expect(refresh).not.toHaveBeenCalled();
  });
});
