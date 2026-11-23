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
      areas: [{ id: 1, nombre: "Obras Municipales", activa: true }],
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
      areas: [],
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
  return render(<PanelAdmin datos={DATOS} />);
}

function irASeccion(nombre: string) {
  const navegacion = screen.getByRole("navigation", {
    name: "Secciones de administración",
  });
  fireEvent.click(within(navegacion).getByRole("link", { name: nombre }));
}

function elegirOpcion(campo: RegExp | string, opcion: string) {
  fireEvent.click(screen.getByLabelText(campo));
  fireEvent.click(screen.getByRole("option", { name: opcion }));
}

const ETIQUETA_CARGO: Record<string, string> = {
  INSPECTOR: "Usuario municipal",
  DIRECTOR: "Director",
  ADMINISTRADOR: "Administrador",
};

beforeEach(() => {
  window.history.replaceState(null, "", "/");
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
  test("muestra una sección a la vez y navega entre ellas", () => {
    renderPanel();

    const navegacion = screen.getByRole("navigation", {
      name: "Secciones de administración",
    });
    expect(within(navegacion).getByText("Gestión de usuarios")).toBeDefined();

    const usuarios = document.getElementById("usuarios") as HTMLElement;
    const areas = document.getElementById("areas") as HTMLElement;
    expect(usuarios.hidden).toBe(false);
    expect(areas.hidden).toBe(true);

    irASeccion("Áreas");

    expect(usuarios.hidden).toBe(true);
    expect(areas.hidden).toBe(false);
    const enlace = within(navegacion).getByRole("link", { name: "Áreas" });
    expect(enlace.getAttribute("aria-current")).toBe("location");
  });

  test("muestra la configuración de avisos de tickets y contratos", async () => {
    renderPanel();
    irASeccion("Parámetros generales");

    expect(
      await screen.findByText("Avisos de vencimiento de tickets"),
    ).toBeDefined();
    expect(screen.getByText("Avisos de vencimiento de contratos")).toBeDefined();
    expect(
      screen.getByRole("checkbox", { name: /repetir los avisos mientras/i }),
    ).toBeDefined();
  });

  test("abre la sección indicada en la URL", () => {
    window.history.replaceState(null, "", "/admin#areas");
    renderPanel();

    const areas = document.getElementById("areas") as HTMLElement;
    expect(areas.hidden).toBe(false);
  });

  test("muestra los catálogos reales y separa usuarios de supervisores", () => {
    renderPanel();
    const usuarios = document.getElementById("usuarios") as HTMLElement;
    expect(within(usuarios).getByText("Carolina Vega")).toBeDefined();

    irASeccion("Supervisores");
    const supervisores = document.getElementById("supervisores") as HTMLElement;
    expect(within(supervisores).getByText("Patricia Muñoz")).toBeDefined();

    irASeccion("Áreas");
    const areas = document.getElementById("areas") as HTMLElement;
    expect(within(areas).getByText("Obras Municipales")).toBeDefined();

    irASeccion("Destinatarios");
    const destinatarios = document.getElementById("destinatarios") as HTMLElement;
    expect(within(destinatarios).getByText("director@muni.cl")).toBeDefined();
  });

  test("crea un área en el catálogo", async () => {
    renderPanel();
    irASeccion("Áreas");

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

  test("rechaza una prioridad con plazo de 0 días", () => {
    renderPanel();
    irASeccion("Prioridades y plazos");

    fireEvent.click(screen.getByRole("button", { name: /nueva prioridad/i }));
    fireEvent.change(screen.getByLabelText(/^Nombre/), {
      target: { value: "Sin plazo" },
    });
    fireEvent.change(screen.getByLabelText(/^Días hábiles de plazo/), {
      target: { value: "0" },
    });
    fireEvent.click(screen.getByRole("button", { name: /^guardar$/i }));

    expect(screen.getByText("El valor mínimo es 1.")).toBeDefined();
    expect(llamada("/api/admin/prioridades", "POST")).toBeUndefined();
  });

  test("crea una empresa con el campo activo del backend", async () => {
    renderPanel();
    irASeccion("Empresas");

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
    irASeccion("Áreas");

    fireEvent.click(screen.getByRole("button", { name: "Editar Áreas" }));
    fireEvent.change(screen.getByLabelText(/^Nombre/), {
      target: { value: "Obras Públicas" },
    });
    fireEvent.click(screen.getByRole("button", { name: /^guardar$/i }));

    await vi.waitFor(() =>
      expect(llamada("/api/admin/areas/1", "PATCH")).toBeTruthy(),
    );
    expect(await screen.findByText("Cambios guardados")).toBeDefined();
  });

  test("borra un área tras confirmar en el modal", async () => {
    renderPanel();
    irASeccion("Áreas");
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
    irASeccion("Áreas");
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
    irASeccion("Áreas");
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

  test("crea un supervisor con empresa y contraseña inicial", async () => {
    renderPanel();
    irASeccion("Supervisores");

    fireEvent.click(
      screen.getByRole("button", { name: /nuevo supervisor/i }),
    );
    expect(screen.queryByLabelText(/^Áreas municipales/)).toBeNull();
    fireEvent.change(screen.getByLabelText(/^Nombre/), {
      target: { value: "Carlos Herrera" },
    });
    fireEvent.change(screen.getByLabelText(/^Correo/), {
      target: { value: "carlos@empresa.cl" },
    });
    fireEvent.change(screen.getByLabelText(/^RUT/), {
      target: { value: "9.123.456-4" },
    });
    elegirOpcion(/^Empresa/, `${EMPRESA.rut} · ${EMPRESA.nombre}`);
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
    fireEvent.change(screen.getByLabelText(/^RUT/), {
      target: { value: "12.345.678-5" },
    });
    fireEvent.click(
      screen.getByRole("checkbox", { name: "Obras Municipales" }),
    );
    fireEvent.change(screen.getByLabelText(/^Contraseña inicial/), {
      target: { value: "password123" },
    });
    fireEvent.click(screen.getByRole("button", { name: /^guardar$/i }));

    await vi.waitFor(() => expect(llamada("/api/admin/usuarios", "POST")).toBeTruthy());
    const [, init] = llamada("/api/admin/usuarios", "POST")!;
    expect(JSON.parse(String(init?.body))).toMatchObject({
      rol: "MUNICIPAL", cargo: "INSPECTOR", areas_ids: ["1"],
    });
  });

  test("permite asignar más de un área a un inspector", async () => {
    render(
      <PanelAdmin
        datos={{
          ...DATOS,
          areas: [
            ...DATOS.areas,
            { id: 2, nombre: "Tránsito", activa: true },
          ],
        }}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: /nuevo usuario/i }));
    fireEvent.change(screen.getByLabelText(/^Nombre/), {
      target: { value: "Inspectora nueva" },
    });
    fireEvent.change(screen.getByLabelText(/^Correo/), {
      target: { value: "nueva@muni.cl" },
    });
    fireEvent.change(screen.getByLabelText(/^RUT/), {
      target: { value: "12.345.678-5" },
    });
    fireEvent.click(
      screen.getByRole("checkbox", { name: "Obras Municipales" }),
    );
    fireEvent.click(screen.getByRole("checkbox", { name: "Tránsito" }));
    fireEvent.change(screen.getByLabelText(/^Contraseña inicial/), {
      target: { value: "password123" },
    });
    fireEvent.click(screen.getByRole("button", { name: /^guardar$/i }));

    await vi.waitFor(() =>
      expect(llamada("/api/admin/usuarios", "POST")).toBeTruthy(),
    );
    const [, init] = llamada("/api/admin/usuarios", "POST")!;
    expect(JSON.parse(String(init?.body))).toMatchObject({
      areas_ids: ["1", "2"],
    });
  });

  test("exige RUT al crear un usuario municipal", () => {
    renderPanel();
    fireEvent.click(screen.getByRole("button", { name: /nuevo usuario/i }));
    fireEvent.change(screen.getByLabelText(/^Nombre/), {
      target: { value: "Inspectora nueva" },
    });
    fireEvent.change(screen.getByLabelText(/^Correo/), {
      target: { value: "nueva@muni.cl" },
    });
    fireEvent.click(
      screen.getByRole("checkbox", { name: "Obras Municipales" }),
    );
    fireEvent.change(screen.getByLabelText(/^Contraseña inicial/), {
      target: { value: "password123" },
    });
    fireEvent.click(screen.getByRole("button", { name: /^guardar$/i }));

    expect(screen.getByText("Este campo es obligatorio.")).toBeDefined();
    expect(llamada("/api/admin/usuarios", "POST")).toBeUndefined();
  });

  test("exige RUT al editar un usuario municipal antiguo sin uno", async () => {
    render(<PanelAdmin datos={{
      ...DATOS,
      usuarios: [{ ...DATOS.usuarios[0], rut: null }, DATOS.usuarios[1]],
    }} />);
    fireEvent.click(screen.getByRole("button", { name: "Editar Usuarios internos" }));
    fireEvent.click(screen.getByRole("button", { name: /^guardar$/i }));

    expect(screen.getByText("Este campo es obligatorio.")).toBeDefined();
    expect(llamada("/api/admin/usuarios/1", "PATCH")).toBeUndefined();

    fireEvent.change(screen.getByLabelText(/^RUT/), {
      target: { value: "12.345.678-5" },
    });
    fireEvent.click(screen.getByRole("button", { name: /^guardar$/i }));

    await vi.waitFor(() => expect(llamada("/api/admin/usuarios/1", "PATCH")).toBeTruthy());
    const [, init] = llamada("/api/admin/usuarios/1", "PATCH")!;
    expect(JSON.parse(String(init?.body))).toMatchObject({ rut: "12.345.678-5" });
  });

  test("exige área a inspectores", () => {
    renderPanel();
    fireEvent.click(screen.getByRole("button", { name: /nuevo usuario/i }));
    fireEvent.change(screen.getByLabelText(/^Nombre/), {
      target: { value: "Municipal" },
    });
    fireEvent.change(screen.getByLabelText(/^Correo/), {
      target: { value: "nuevo@muni.cl" },
    });
    fireEvent.change(screen.getByLabelText(/^RUT/), {
      target: { value: "12.345.678-5" },
    });
    elegirOpcion(/^Cargo/, ETIQUETA_CARGO.INSPECTOR);
    fireEvent.change(screen.getByLabelText(/^Contraseña inicial/), {
      target: { value: "password123" },
    });
    fireEvent.click(screen.getByRole("button", { name: /^guardar$/i }));

    expect(screen.getByText("Este campo es obligatorio.")).toBeDefined();
    expect(llamada("/api/admin/usuarios", "POST")).toBeUndefined();
  });

  test("permite crear un director sin área", async () => {
    renderPanel();
    fireEvent.click(screen.getByRole("button", { name: /nuevo usuario/i }));
    fireEvent.change(screen.getByLabelText(/^Nombre/), {
      target: { value: "Directora" },
    });
    fireEvent.change(screen.getByLabelText(/^Correo/), {
      target: { value: "directora@muni.cl" },
    });
    fireEvent.change(screen.getByLabelText(/^RUT/), {
      target: { value: "12.345.678-5" },
    });
    elegirOpcion(/^Cargo/, ETIQUETA_CARGO.DIRECTOR);
    expect(screen.queryByLabelText(/^Áreas municipales/)).toBeNull();
    fireEvent.change(screen.getByLabelText(/^Contraseña inicial/), {
      target: { value: "password123" },
    });
    fireEvent.click(screen.getByRole("button", { name: /^guardar$/i }));

    await vi.waitFor(() => expect(llamada("/api/admin/usuarios", "POST")).toBeTruthy());
    const [, init] = llamada("/api/admin/usuarios", "POST")!;
    expect(JSON.parse(String(init?.body))).toEqual({
      rol: "MUNICIPAL",
      cargo: "DIRECTOR",
      nombre: "Directora",
      correo: "directora@muni.cl",
      rut: "12.345.678-5",
      password: "password123",
      is_active: true,
    });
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
    fireEvent.change(screen.getByLabelText(/^RUT/), {
      target: { value: "12.345.678-5" },
    });
    elegirOpcion(/^Cargo/, "Administrador");
    expect(screen.queryByLabelText(/^Áreas municipales/)).toBeNull();
    fireEvent.change(screen.getByLabelText(/^Contraseña inicial/), {
      target: { value: "password123" },
    });
    fireEvent.click(screen.getByRole("button", { name: /^guardar$/i }));

    await vi.waitFor(() => expect(llamada("/api/admin/usuarios", "POST")).toBeTruthy());
    const [, init] = llamada("/api/admin/usuarios", "POST")!;
    expect(JSON.parse(String(init?.body))).toEqual({
      rol: "MUNICIPAL",
      cargo: "ADMINISTRADOR",
      nombre: "Administrador",
      correo: "admin@muni.cl",
      rut: "12.345.678-5",
      password: "password123",
      is_active: true,
    });
  });

  test("identifica cuentas pendientes y permite asignarles un área", async () => {
    render(<PanelAdmin datos={{
      ...DATOS,
      usuarios: [
        { ...DATOS.usuarios[0], area_id: null, area: null, areas: [] },
        DATOS.usuarios[1],
      ],
    }} />);
    expect(screen.getByText(/1 usuario municipal pendiente/)).toBeDefined();
    expect(screen.getByText("Sin áreas asignadas")).toBeDefined();
    fireEvent.click(screen.getByRole("button", { name: "Editar Usuarios internos" }));
    fireEvent.click(
      screen.getByRole("checkbox", { name: "Obras Municipales" }),
    );
    fireEvent.click(screen.getByRole("button", { name: /^guardar$/i }));

    await vi.waitFor(() => expect(llamada("/api/admin/usuarios/1", "PATCH")).toBeTruthy());
    const [, init] = llamada("/api/admin/usuarios/1", "PATCH")!;
    expect(JSON.parse(String(init?.body))).toMatchObject({ areas_ids: ["1"] });
    expect(JSON.parse(String(init?.body))).not.toHaveProperty("password");
  });

  test("muestra el área actual al editar y señala las áreas inactivas", () => {
    render(<PanelAdmin datos={{
      ...DATOS,
      usuarios: [{
        ...DATOS.usuarios[0], area_id: 2,
        area: { id: 2, nombre: "Unidad antigua", activa: false },
        areas: [{ id: 2, nombre: "Unidad antigua", activa: false }],
      }],
    }} />);
    expect(screen.getByText(/1 usuario municipal pendiente/)).toBeDefined();
    fireEvent.click(screen.getByRole("button", { name: "Editar Usuarios internos" }));

    const opcion = screen.getByRole("checkbox", {
      name: "Unidad antigua (inactiva)",
    }) as HTMLInputElement;
    expect(opcion.checked).toBe(true);
    expect(opcion.disabled).toBe(true);
    expect(
      screen.getByRole("checkbox", { name: "Obras Municipales" }),
    ).toBeDefined();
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

  test("desplaza el formulario a la vista al abrirlo", async () => {
    const scroll = vi.spyOn(Element.prototype, "scrollIntoView");
    try {
      renderPanel();
      fireEvent.click(screen.getByRole("button", { name: /nuevo usuario/i }));

      await vi.waitFor(() => expect(scroll).toHaveBeenCalled());
      expect((scroll.mock.contexts[0] as HTMLElement).className).toContain(
        "form-admin",
      );
    } finally {
      scroll.mockRestore();
    }
  });

  test("formatea el RUT mientras se escribe", () => {
    renderPanel();
    irASeccion("Supervisores");

    fireEvent.click(screen.getByRole("button", { name: /nuevo supervisor/i }));
    const rut = screen.getByLabelText(/^RUT/) as HTMLInputElement;
    fireEvent.change(rut, { target: { value: "8765432k" } });

    expect(rut.value).toBe("8.765.432-K");
  });

  test("bloquea el envío con un RUT inválido", async () => {
    renderPanel();
    irASeccion("Supervisores");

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
    elegirOpcion(/^Empresa/, `${EMPRESA.rut} · ${EMPRESA.nombre}`);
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
    irASeccion("Áreas");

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
