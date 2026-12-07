import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import type { Contrato } from "@/lib/datos/tipos";
import { MAX_FOTOS, MAX_TAMANO_FOTO_ORIGINAL } from "@/lib/nuevo-ticket";
import { FormularioNuevoTicket } from "./formulario";

vi.mock("@/components/mapa-simulado", () => ({
  MapaReferencial: ({
    coords,
    onCoordsChange,
  }: {
    coords?: string;
    onCoordsChange?: (coords: string) => void;
  }) => (
    <div>
      <span>{coords ?? "Sin coordenadas registradas"}</span>
      {onCoordsChange ? (
        <button
          type="button"
          onClick={() => onCoordsChange("-33.500000, -70.700000")}
        >
          Mover pin
        </button>
      ) : null}
    </div>
  ),
}));

const CONTRATOS: Contrato[] = [
  {
    codigo: "CT-2024-018",
    idLicitacion: "",
    nombre: "Mejoramiento Avenida Principal, Etapa II",
    rutEmpresa: "76.123.456-0",
    empresa: "Constructora Los Andes SpA",
    fechaInicio: "02-01-2026",
    fechaTermino: "31-12-2026",
    diaRespuestaTicket: 3,
    vigente: true,
    montoActual: null,
    ordenesCompra: [],
    historialMontos: [],
  },
  {
    codigo: "CT-2026-005",
    idLicitacion: "",
    nombre: "Reposición Luminarias Sector Oriente",
    rutEmpresa: "76.123.456-0",
    empresa: "Constructora Los Andes SpA",
    fechaInicio: "01-02-2026",
    fechaTermino: "31-01-2027",
    diaRespuestaTicket: 5,
    vigente: false,
    montoActual: null,
    ordenesCompra: [],
    historialMontos: [],
  },
  {
    codigo: "CT-2025-031",
    idLicitacion: "",
    nombre: "Mantención de Áreas Verdes Sector Norte",
    rutEmpresa: "77.890.123-4",
    empresa: "Servicios Integrales Verde Sur SpA",
    fechaInicio: "01-03-2025",
    fechaTermino: "28-02-2027",
    diaRespuestaTicket: 5,
    vigente: true,
    montoActual: null,
    ordenesCompra: [],
    historialMontos: [],
  },
  {
    codigo: "CT-2025-027",
    idLicitacion: "",
    nombre: "Pavimentación Calle Los Álamos",
    rutEmpresa: "78.456.789-3",
    empresa: "Pavimentos Urbanos Ltda.",
    fechaInicio: "15-09-2025",
    fechaTermino: "14-03-2026",
    diaRespuestaTicket: 4,
    vigente: true,
    montoActual: null,
    ordenesCompra: [],
    historialMontos: [],
  },
  {
    codigo: "CT-2024-011",
    idLicitacion: "",
    nombre: "Servicio de Aseo y Recolección Domiciliaria",
    rutEmpresa: "79.321.654-8",
    empresa: "Mantención Vial del Centro Ltda.",
    fechaInicio: "01-07-2024",
    fechaTermino: "30-06-2026",
    diaRespuestaTicket: 3,
    vigente: false,
    montoActual: null,
    ordenesCompra: [],
    historialMontos: [],
  },
];

const fetchMock = vi.fn();

type ExitoPosicion = (posicion: StubPosicion) => void;
type FalloPosicion = (error: { code: number }) => void;

interface StubPosicion {
  coords: {
    latitude: number;
    longitude: number;
    accuracy: number;
    altitude: null;
    altitudeAccuracy: null;
    heading: null;
    speed: null;
  };
  timestamp: number;
}

function respuestaBackend(status: number, cuerpo: unknown) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => cuerpo,
  } as Response;
}

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
  fetchMock.mockReset();
});

afterEach(() => {
  vi.unstubAllGlobals();
  Object.defineProperty(navigator, "geolocation", {
    value: undefined,
    configurable: true,
  });
});

function renderFormulario(
  opciones: {
    puedeModificarFecha?: boolean;
    areaFija?: boolean;
    sinSupervisores?: boolean;
    puedeAsignarResponsable?: boolean;
  } = {},
) {
  render(
    <FormularioNuevoTicket
      creador="Carolina Vega"
      puedeModificarFecha={opciones.puedeModificarFecha}
      areaFija={opciones.areaFija}
      contratos={CONTRATOS}
      empresas={[
        { rut: "76.123.456-0", nombre: "Constructora Los Andes SpA" },
        { rut: "77.890.123-4", nombre: "Servicios Integrales Verde Sur SpA" },
        { rut: "78.456.789-3", nombre: "Pavimentos Urbanos Ltda." },
        { rut: "79.321.654-8", nombre: "Mantención Vial del Centro Ltda." },
      ]}
      puedeAsignarResponsable={opciones.puedeAsignarResponsable}
      inspectores={
        opciones.puedeAsignarResponsable
          ? [
              { id: 7, nombre: "Ana Inspectora", areas: ["Obras Municipales"] },
              { id: 8, nombre: "Luis Inspector", areas: ["Medio Ambiente"] },
            ]
          : []
      }
      supervisores={opciones.sinSupervisores ? [] : [
        {
          id: 1,
          nombre: "Patricia Muñoz",
          rut: "9.876.543-3",
          empresa_rut: "76.123.456-0",
        },
        {
          id: 2,
          nombre: "Carlos Herrera",
          rut: "9.123.456-4",
          empresa_rut: "78.456.789-3",
        },
        {
          id: 3,
          nombre: "Andrea Rojas",
          rut: "8.987.654-0",
          empresa_rut: "77.890.123-4",
        },
        {
          id: 4,
          nombre: "Felipe Contreras",
          rut: "8.456.789-2",
          empresa_rut: "79.321.654-8",
        },
      ]}
      areas={["Obras Municipales", "Medio Ambiente"]}
      prioridades={[
        { codigo: "NORMAL", nombre: "Normal", dias_habiles: 5 },
        { codigo: "BAJA", nombre: "Baja", dias_habiles: 10 },
      ]}
    />,
  );
}

function elegirOpcion(campo: RegExp | string, opcion: string) {
  fireEvent.click(screen.getByLabelText(campo));
  fireEvent.click(screen.getByRole("option", { name: opcion }));
}

function completarCampos() {
  elegirOpcion(/Empresa o entidad/, "Constructora Los Andes SpA");
  elegirOpcion(/Área responsable/, "Obras Municipales");
  fireEvent.change(screen.getByLabelText(/Descripción de la observación/), {
    target: { value: "Fisuras longitudinales en la calzada." },
  });
  fireEvent.change(screen.getByLabelText(/Dirección/), {
    target: { value: "Av. Principal 1220" },
  });
}

function archivoFoto(nombre: string, tamano = 1024) {
  const archivo = new File(["foto"], nombre, { type: "image/jpeg" });
  Object.defineProperty(archivo, "size", { value: tamano });
  return archivo;
}

async function subirFoto(nombre: string) {
  fireEvent.change(screen.getByLabelText(/Tomar foto/), {
    target: { files: [archivoFoto(nombre)] },
  });
  await screen.findByRole("img", { name: nombre });
  // El botón cambia a "Procesando fotos…" mientras se optimizan los archivos.
  await waitFor(() =>
    expect(screen.getByRole("button", { name: /crear ticket/i })).toBeDefined(),
  );
}

function instalarGeolocacion(
  obtener: (exito: ExitoPosicion, fallo: FalloPosicion) => void,
) {
  Object.defineProperty(navigator, "geolocation", {
    value: { getCurrentPosition: obtener },
    configurable: true,
  });
}

function posicion(latitud: number, longitud: number, precision = 10): StubPosicion {
  return {
    coords: {
      latitude: latitud,
      longitude: longitud,
      accuracy: precision,
      altitude: null,
      altitudeAccuracy: null,
      heading: null,
      speed: null,
    },
    timestamp: Date.now(),
  };
}

describe("FormularioNuevoTicket", () => {
  test("sin equipo activo permite guardar borrador y bloquea la emisión", async () => {
    renderFormulario({ sinSupervisores: true });
    completarCampos();
    await subirFoto("observacion.jpg");
    expect(screen.getByText(/Puedes guardar el borrador/)).toBeDefined();
    expect((screen.getByRole("button", { name: /crear ticket/i }) as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByRole("button", { name: /guardar borrador/i }) as HTMLButtonElement).disabled).toBe(false);
    expect(screen.queryByLabelText(/Supervisor asignado/)).toBeNull();
  });
  test("fija el área del funcionario", () => {
    renderFormulario({ areaFija: true });
    const area = screen.getByLabelText(/Área responsable/) as HTMLButtonElement;
    expect(area.dataset.value).toBe("Obras Municipales");
    expect(area.disabled).toBe(true);
    expect(area.className).toContain("border-ink-200/80");
  });

  test("permite seleccionar el área al administrador", () => {
    renderFormulario();
    const area = screen.getByLabelText(/Área responsable/) as HTMLButtonElement;
    expect(area.disabled).toBe(false);
    elegirOpcion(/Área responsable/, "Medio Ambiente");
    expect(area.dataset.value).toBe("Medio Ambiente");
  });

  test("admin elige inspector del área sin autoselección", () => {
    renderFormulario({ puedeAsignarResponsable: true });
    elegirOpcion(/Área responsable/, "Obras Municipales");
    const responsable = screen.getByLabelText(
      /Inspector responsable/,
    ) as HTMLButtonElement;
    expect(responsable.dataset.value).toBe("");
    elegirOpcion(/Inspector responsable/, "Ana Inspectora");
    expect(responsable.dataset.value).toBe("7");
    expect(screen.queryByRole("option", { name: "Luis Inspector" })).toBeNull();
  });

  test("muestra las fotografías antes que los datos del ticket", () => {
    renderFormulario();

    const titulos = screen
      .getAllByRole("heading", { level: 2 })
      .map((titulo) => titulo.textContent);

    expect(titulos).toEqual([
      "Fotografías iniciales",
      "Antecedentes",
      "Datos del ticket",
      "Ubicación",
    ]);
  });

  test("no permite crear el ticket sin completar campos ni fotografías", () => {
    renderFormulario();

    fireEvent.click(screen.getByRole("button", { name: /crear ticket/i }));

    expect(screen.getByText("Selecciona la empresa o entidad.")).toBeDefined();
    expect(
      screen.getByText("Agrega al menos una fotografía de la evidencia."),
    ).toBeDefined();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(screen.queryByText(/creado correctamente/i)).toBeNull();
  });

  test("no permite crear el ticket sin dirección", async () => {
    renderFormulario();
    completarCampos();
    await subirFoto("IMG_1034.jpg");
    fireEvent.change(screen.getByLabelText(/Dirección/), {
      target: { value: "   " },
    });

    fireEvent.click(screen.getByRole("button", { name: /crear ticket/i }));

    expect(
      screen.getByText("Indica la dirección del lugar observado."),
    ).toBeDefined();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test("lleva la vista al primer campo faltante al crear el ticket", async () => {
    const scroll = vi.spyOn(Element.prototype, "scrollIntoView");
    try {
      renderFormulario();
      await subirFoto("IMG_1034.jpg");

      fireEvent.click(screen.getByRole("button", { name: /crear ticket/i }));

      expect(screen.getByText("Selecciona la empresa o entidad.")).toBeDefined();
      expect(scroll).toHaveBeenCalled();
      expect(document.activeElement?.getAttribute("role")).toBe("combobox");
    } finally {
      scroll.mockRestore();
    }
  });

  test("lleva la vista a las fotografías cuando falta la evidencia", () => {
    const scroll = vi.spyOn(Element.prototype, "scrollIntoView");
    try {
      renderFormulario();
      completarCampos();

      fireEvent.click(screen.getByRole("button", { name: /crear ticket/i }));

      expect(
        screen.getByText("Agrega al menos una fotografía de la evidencia."),
      ).toBeDefined();
      expect(scroll.mock.contexts[0]).toBe(
        document.querySelector('[data-campo="fotos"]'),
      );
    } finally {
      scroll.mockRestore();
    }
  });

  test("crea el ticket con los datos completos y una fotografía", async () => {
    fetchMock.mockResolvedValueOnce(
      respuestaBackend(201, { codigo: "FIS-2026-0001", numero: 1 }),
    );
    renderFormulario();

    completarCampos();
    await subirFoto("IMG_1034.jpg");
    fireEvent.click(screen.getByRole("button", { name: /crear ticket/i }));

    expect(
      await screen.findByText(/FIS-2026-0001/, undefined, { timeout: 3_000 }),
    ).toBeDefined();
    expect(screen.getByText(/creado correctamente/i)).toBeDefined();
    expect(screen.getByText(/Constructora Los Andes SpA/)).toBeDefined();

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/tickets");
    expect(init.method).toBe("POST");
    expect(init.body.get("fecha_observacion")).toMatch(
      /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/,
    );
    expect(init.body.get("empresa_rut")).toBe("76.123.456-0");
    expect(init.body.get("contrato")).toBe("CT-2024-018");
    expect(init.body.get("supervisor_rut")).toBeNull();
    expect(init.body.getAll("fotos")).toHaveLength(1);
  });

  test("selecciona automáticamente contrato y supervisor si la empresa tiene uno", () => {
    renderFormulario();

    elegirOpcion(/Empresa o entidad/, "Pavimentos Urbanos Ltda.");

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(
      screen.getByDisplayValue("CT-2025-027 · Pavimentación Calle Los Álamos (Vigente)"),
    ).toBeDefined();
    expect(screen.getByText("Carlos Herrera (9.123.456-4)")).toBeDefined();
    expect(screen.getByLabelText(/Contrato asociado/).tagName).toBe("INPUT");
    expect(screen.queryByLabelText(/Supervisor asignado/)).toBeNull();
  });

  test("advierte si la empresa no tiene contrato vigente", () => {
    renderFormulario();
    const empresa = screen.getByLabelText(
      /Empresa o entidad/,
    ) as HTMLButtonElement;

    elegirOpcion(/Empresa o entidad/, "Mantención Vial del Centro Ltda.");

    expect(
      screen.getByText(/Esta empresa no tiene un contrato vigente activo/),
    ).toBeDefined();
    expect(empresa.dataset.value).toBe("79.321.654-8");
  });

  test("bloquea el envío para una empresa sin contrato vigente", () => {
    renderFormulario();
    elegirOpcion(/Empresa o entidad/, "Mantención Vial del Centro Ltda.");
    const crear = screen.getByRole("button", { name: /crear ticket/i }) as HTMLButtonElement;
    expect(crear.disabled).toBe(true);
    fireEvent.click(crear);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test("selecciona el contrato vigente e ignora el contrato terminado", () => {
    renderFormulario();

    elegirOpcion(/Empresa o entidad/, "Constructora Los Andes SpA");

    const contrato = screen.getByLabelText(/Contrato asociado/) as HTMLInputElement;
    expect(contrato.readOnly).toBe(true);
    expect(contrato.value).toContain("CT-2024-018");
    expect(contrato.value).not.toContain("CT-2026-005");
  });

  test("actualiza contrato y supervisor al cambiar de empresa", () => {
    renderFormulario();

    elegirOpcion(/Empresa o entidad/, "Constructora Los Andes SpA");
    elegirOpcion(/Empresa o entidad/, "Servicios Integrales Verde Sur SpA");

    expect(
      screen.getByDisplayValue(
        "CT-2025-031 · Mantención de Áreas Verdes Sector Norte (Vigente)",
      ),
    ).toBeDefined();
    expect(screen.getByText("Andrea Rojas (8.987.654-0)")).toBeDefined();
  });

  test("muestra la fecha y hora como campo no modificable por defecto", () => {
    renderFormulario();

    const fecha = screen.getByLabelText(/Fecha y hora/) as HTMLInputElement;

    expect(fecha.type).toBe("text");
    expect(fecha.readOnly).toBe(true);
    expect(screen.getByText(/no es modificable/i)).toBeDefined();
  });

  test("permite modificar la fecha cuando el administrador lo habilita", async () => {
    fetchMock.mockResolvedValueOnce(
      respuestaBackend(201, { codigo: "FIS-2026-0001", numero: 1 }),
    );
    renderFormulario({ puedeModificarFecha: true });

    const fecha = screen.getByLabelText(/Fecha y hora/) as HTMLInputElement;
    expect(fecha.type).toBe("datetime-local");

    fireEvent.change(fecha, { target: { value: "2026-09-29T09:30" } });
    completarCampos();
    await subirFoto("IMG_1034.jpg");
    fireEvent.click(screen.getByRole("button", { name: /crear ticket/i }));

    expect(await screen.findByText(/FIS-2026-0001/)).toBeDefined();
    const [, init] = fetchMock.mock.calls[0];
    expect(init.body.get("fecha_observacion")).toBe("2026-09-29T09:30");
  });

  test("crea el ticket incluyendo los campos de ubicación", async () => {
    fetchMock.mockResolvedValueOnce(
      respuestaBackend(201, { codigo: "FIS-2026-0001", numero: 1 }),
    );
    renderFormulario();

    completarCampos();
    await subirFoto("IMG_1034.jpg");
    fireEvent.change(screen.getByLabelText(/Dirección/), {
      target: { value: "Av. Principal 1220" },
    });
    fireEvent.change(screen.getByLabelText(/Coordenadas/), {
      target: { value: "-33.442140, -70.653400" },
    });
    fireEvent.click(screen.getByRole("button", { name: /crear ticket/i }));

    expect(await screen.findByText(/FIS-2026-0001/)).toBeDefined();

    const [, init] = fetchMock.mock.calls[0];
    expect(init.body.get("direccion")).toBe("Av. Principal 1220");
    expect(init.body.get("latitud")).toBe("-33.44214");
    expect(init.body.get("longitud")).toBe("-70.6534");
  });

  test("muestra los errores 400 del backend en sus campos", async () => {
    fetchMock.mockResolvedValueOnce(
      respuestaBackend(400, {
        fecha_observacion: ["La fecha y hora no es válida."],
      }),
    );
    renderFormulario();

    completarCampos();
    await subirFoto("IMG_1034.jpg");
    fireEvent.click(screen.getByRole("button", { name: /crear ticket/i }));

    expect(
      await screen.findByText("La fecha y hora no es válida."),
    ).toBeDefined();
    expect(screen.queryByText(/creado correctamente/i)).toBeNull();
  });

  test("avisa sesión expirada sin perder los datos", async () => {
    fetchMock.mockResolvedValueOnce(
      respuestaBackend(401, { error: "sesion-expirada" }),
    );
    renderFormulario();

    completarCampos();
    await subirFoto("IMG_1034.jpg");
    fireEvent.click(screen.getByRole("button", { name: /crear ticket/i }));

    expect(await screen.findByText(/sesión expiró/i)).toBeDefined();

    const empresa = screen.getByLabelText(
      /Empresa o entidad/,
    ) as HTMLButtonElement;
    expect(empresa.dataset.value).toBe("76.123.456-0");
    expect(
      screen.getByDisplayValue("Fisuras longitudinales en la calzada."),
    ).toBeDefined();
  });

  test("avisa cuando no hay conexión con el servidor", async () => {
    fetchMock.mockRejectedValueOnce(new TypeError("fetch failed"));
    renderFormulario();

    completarCampos();
    await subirFoto("IMG_1034.jpg");
    fireEvent.click(screen.getByRole("button", { name: /crear ticket/i }));

    expect(await screen.findByText(/No se pudo conectar/)).toBeDefined();
  });

  test("deshabilita el botón mientras envía", async () => {
    let resolver: (valor: Response) => void = () => {};
    fetchMock.mockImplementationOnce(
      () =>
        new Promise<Response>((resolve) => {
          resolver = resolve;
        }),
    );
    renderFormulario();

    completarCampos();
    await subirFoto("IMG_1034.jpg");
    fireEvent.click(screen.getByRole("button", { name: /crear ticket/i }));

    const boton = screen.getByRole("button", { name: /creando/i });
    expect(boton).toHaveProperty("disabled", true);

    resolver(respuestaBackend(201, { codigo: "FIS-2026-0001" }));

    expect(await screen.findByText(/FIS-2026-0001/)).toBeDefined();
  });

  test("permite quitar una fotografía agregada", async () => {
    renderFormulario();

    await subirFoto("IMG_1034.jpg");
    expect(screen.getByRole("img", { name: "IMG_1034.jpg" })).toBeDefined();

    fireEvent.click(
      screen.getByRole("button", { name: /quitar IMG_1034.jpg/i }),
    );

    expect(screen.queryByRole("img", { name: "IMG_1034.jpg" })).toBeNull();
  });

  test("rechaza fotografías que superan los 25 MB", async () => {
    renderFormulario();

    fireEvent.change(screen.getByLabelText(/Tomar foto/), {
      target: { files: [archivoFoto("enorme.jpg", MAX_TAMANO_FOTO_ORIGINAL + 1)] },
    });

    expect(await screen.findByText(/superar los 25 MB/)).toBeDefined();
    expect(screen.queryByRole("img", { name: "enorme.jpg" })).toBeNull();
  });

  test("respeta el máximo de fotografías", async () => {
    renderFormulario();

    const archivos = Array.from({ length: MAX_FOTOS + 1 }, (_, i) =>
      archivoFoto(`foto-${i}.jpg`),
    );
    fireEvent.change(screen.getByLabelText(/Tomar foto/), {
      target: { files: archivos },
    });

    expect(await screen.findAllByRole("img")).toHaveLength(MAX_FOTOS);
    expect(screen.getByText(/máximo de 5 fotografías/)).toBeDefined();
  });

  test("recalcula el plazo al cambiar la prioridad", () => {
    renderFormulario();

    elegirOpcion(/Prioridad/, "Baja · 10 días hábiles");

    expect(screen.getByDisplayValue("10 días hábiles")).toBeDefined();
  });

  describe("usar mi ubicación", () => {
    test("completa coordenadas y dirección al autorizar el permiso", async () => {
      fetchMock.mockResolvedValueOnce(
        respuestaBackend(200, {
          direccion: "Av. Principal 1220",
          sector: "Centro",
        }),
      );
      instalarGeolocacion((exito) => exito(posicion(-33.44214, -70.6534)));
      renderFormulario();

      fireEvent.click(
        screen.getByRole("button", { name: /usar mi ubicación/i }),
      );

      expect(
        await screen.findByDisplayValue("-33.442140, -70.653400"),
      ).toBeDefined();
      expect(await screen.findByDisplayValue("Av. Principal 1220")).toBeDefined();
    });

    test("muestra la atribución del servicio de mapas tras sugerir dirección", async () => {
      fetchMock.mockResolvedValueOnce(
        respuestaBackend(200, {
          direccion: "Av. Principal 1220",
          sector: "Centro",
        }),
      );
      instalarGeolocacion((exito) => exito(posicion(-33.44214, -70.6534)));
      renderFormulario();

      fireEvent.click(
        screen.getByRole("button", { name: /usar mi ubicación/i }),
      );

      expect(
        await screen.findByText(/openstreetmap/i, { exact: false }),
      ).toBeDefined();
    });

    test("muestra las coordenadas en el mapa referencial", async () => {
      fetchMock.mockResolvedValueOnce(
        respuestaBackend(200, { direccion: "", sector: "" }),
      );
      instalarGeolocacion((exito) => exito(posicion(-33.44214, -70.6534)));
      renderFormulario();

      fireEvent.click(
        screen.getByRole("button", { name: /usar mi ubicación/i }),
      );

      expect(
        await screen.findByDisplayValue("-33.442140, -70.653400"),
      ).toBeDefined();
      expect(
        await screen.findAllByText("-33.442140, -70.653400"),
      ).not.toHaveLength(0);
    });

    test("deja coordenadas sin dirección si la geocodificación falla", async () => {
      fetchMock.mockResolvedValueOnce(respuestaBackend(502, { error: "x" }));
      instalarGeolocacion((exito) => exito(posicion(-33.44214, -70.6534)));
      renderFormulario();

      fireEvent.click(
        screen.getByRole("button", { name: /usar mi ubicación/i }),
      );

      expect(
        await screen.findByDisplayValue("-33.442140, -70.653400"),
      ).toBeDefined();
      expect(screen.getByLabelText(/Dirección/)).toHaveProperty("value", "");
    });

    test("avisa rechazo del permiso y deja campos editables", async () => {
      instalarGeolocacion((_exito, fallo) => fallo({ code: 1 }));
      renderFormulario();

      fireEvent.click(
        screen.getByRole("button", { name: /usar mi ubicación/i }),
      );

      expect(await screen.findByText(/no autorizaste/i)).toBeDefined();
      expect(
        screen.queryByText(/openstreetmap/i, { exact: false }),
      ).toBeNull();
    });

    test("avisa cuando el navegador no soporta geolocalización", async () => {
      renderFormulario();

      fireEvent.click(
        screen.getByRole("button", { name: /usar mi ubicación/i }),
      );

      expect(
        await screen.findByText(/no se pudo obtener la ubicación/i),
      ).toBeDefined();
    });

    test("deshabilita el botón mientras obtiene la posición", async () => {
      let liberarLectura: (posicion: StubPosicion) => void = () => {};
      instalarGeolocacion((exito) => {
        liberarLectura = exito;
      });
      renderFormulario();

      fireEvent.click(
        screen.getByRole("button", { name: /usar mi ubicación/i }),
      );

      await vi.waitFor(() => {
        expect(
          screen
            .getByRole("button", { name: /obteniendo ubicación/i }),
        ).toHaveProperty("disabled", true);
      });

      liberarLectura(posicion(-33.44214, -70.6534));
      expect(
        await screen.findByDisplayValue("-33.442140, -70.653400"),
      ).toBeDefined();
    });
  });

  describe("mover el pin en el mapa", () => {
    test("actualiza la dirección con la nueva ubicación", async () => {
      fetchMock.mockResolvedValueOnce(
        respuestaBackend(200, {
          direccion: "Calle Nueva 456",
          sector: "Sector Poniente",
        }),
      );
      renderFormulario();

      fireEvent.click(screen.getByRole("button", { name: /mover pin/i }));

      expect(await screen.findByDisplayValue("Calle Nueva 456")).toBeDefined();
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/geocodificacion?lat=-33.5&lon=-70.7",
        { cache: "no-store" },
      );
      expect(
        screen.getByText(/openstreetmap/i, { exact: false }),
      ).toBeDefined();
    });

    test("vacía la dirección si no se encuentra la nueva ubicación", async () => {
      renderFormulario();
      fireEvent.change(screen.getByLabelText(/Dirección/), {
        target: { value: "Dirección antigua" },
      });
      fetchMock.mockResolvedValueOnce(respuestaBackend(200, null));

      fireEvent.click(screen.getByRole("button", { name: /mover pin/i }));

      await waitFor(() => {
        expect(fetchMock).toHaveBeenCalled();
      });
      expect(screen.getByLabelText(/Dirección/)).toHaveProperty("value", "");
      expect(
        screen.getByDisplayValue("-33.500000, -70.700000"),
      ).toBeDefined();
    });
  });

  describe("sugerencias de dirección", () => {
    test("busca al escribir y mueve el mapa al elegir una sugerencia", async () => {
      fetchMock.mockResolvedValueOnce(
        respuestaBackend(200, [
          {
            id: "123",
            direccion: "Av. Principal 1220",
            sector: "Centro",
            etiqueta: "Av. Principal 1220, Nacimiento",
            latitud: -33.5,
            longitud: -70.7,
          },
        ]),
      );
      renderFormulario();

      fireEvent.change(screen.getByLabelText(/Dirección/), {
        target: { value: "Av. Principal 1220" },
      });

      const sugerencia = await screen.findByRole(
        "button",
        { name: /Av\. Principal 1220, Nacimiento/i },
        { timeout: 2000 },
      );
      fireEvent.click(sugerencia);

      expect(screen.getByLabelText(/Dirección/)).toHaveProperty(
        "value",
        "Av. Principal 1220",
      );
      expect(
        screen.getByDisplayValue("-33.500000, -70.700000"),
      ).toBeDefined();
    });

    test("oculta las sugerencias al hacer clic fuera", async () => {
      fetchMock.mockResolvedValueOnce(
        respuestaBackend(200, [
          {
            id: "123",
            direccion: "Av. Principal 1220",
            sector: "Centro",
            etiqueta: "Av. Principal 1220, Nacimiento",
            latitud: -33.5,
            longitud: -70.7,
          },
        ]),
      );
      renderFormulario();

      fireEvent.change(screen.getByLabelText(/Dirección/), {
        target: { value: "Av. Principal 1220" },
      });

      const sugerencia = await screen.findByRole(
        "button",
        { name: /Av\. Principal 1220, Nacimiento/i },
        { timeout: 2000 },
      );
      expect(sugerencia).toBeDefined();

      fireEvent.pointerDown(document.body);

      await waitFor(() => {
        expect(
          screen.queryByRole("button", {
            name: /Av\. Principal 1220, Nacimiento/i,
          }),
        ).toBeNull();
      });
    });
  });

  describe("errores específicos del servidor", () => {
    test("una foto rechazada se marca con su nombre y motivo", async () => {
      fetchMock.mockResolvedValueOnce(
        respuestaBackend(400, {
          fotos: {
            "0": ["Adjunte una imagen válida. El archivo adjunto está dañado."],
          },
        }),
      );
      renderFormulario();

      completarCampos();
      await subirFoto("foto-danada.jpg");
      fireEvent.click(screen.getByRole("button", { name: /crear ticket/i }));

      const mensaje = await screen.findByText(/Adjunte una imagen válida/);
      expect(mensaje.textContent).toContain("foto-danada.jpg");
      expect(
        screen
          .getByRole("img", { name: "foto-danada.jpg" })
          .parentElement?.getAttribute("aria-invalid"),
      ).toBe("true");
      expect(screen.queryByText(/Revisa los datos ingresados/)).toBeNull();
    });

    test("un error de campo del servidor se muestra y lleva la vista al campo", async () => {
      fetchMock.mockResolvedValueOnce(
        respuestaBackend(400, {
          descripcion: ["Este campo es obligatorio."],
        }),
      );
      const scroll = vi.spyOn(Element.prototype, "scrollIntoView");
      try {
        renderFormulario();

        completarCampos();
        await subirFoto("IMG_1034.jpg");
        fireEvent.click(screen.getByRole("button", { name: /crear ticket/i }));

        expect(await screen.findByText("Este campo es obligatorio.")).toBeDefined();
        expect(scroll).toHaveBeenCalled();
        expect(document.activeElement?.tagName).toBe("TEXTAREA");
      } finally {
        scroll.mockRestore();
      }
    });

    test("un error interno muestra la referencia y conserva los datos", async () => {
      fetchMock.mockResolvedValueOnce(
        respuestaBackend(500, {
          error: "error-interno",
          referencia: "a1b2c3d4",
        }),
      );
      renderFormulario();

      completarCampos();
      await subirFoto("IMG_1034.jpg");
      fireEvent.click(screen.getByRole("button", { name: /crear ticket/i }));

      expect(await screen.findByText(/Referencia: a1b2c3d4\./)).toBeDefined();
      expect(
        screen.getByDisplayValue("Fisuras longitudinales en la calzada."),
      ).toBeDefined();
      expect(
        screen.getByRole("img", { name: "IMG_1034.jpg" }),
      ).toBeDefined();
    });

    test("un error interno sin JSON no muestra referencia", async () => {
      fetchMock.mockResolvedValueOnce({
        ok: false,
        status: 500,
        json: async () => {
          throw new Error("respuesta no JSON");
        },
      } as unknown as Response);
      renderFormulario();

      completarCampos();
      await subirFoto("IMG_1034.jpg");
      fireEvent.click(screen.getByRole("button", { name: /crear ticket/i }));

      expect(await screen.findByText(/no pudo guardar el ticket/)).toBeDefined();
      expect(screen.queryByText(/Referencia:/)).toBeNull();
    });

    test("un 413 pide quitar archivos", async () => {
      fetchMock.mockResolvedValueOnce(respuestaBackend(413, {}));
      renderFormulario();

      completarCampos();
      await subirFoto("IMG_1034.jpg");
      fireEvent.click(screen.getByRole("button", { name: /crear ticket/i }));

      expect(await screen.findByText(/Quita alguno/)).toBeDefined();
    });

    test("un 400 con detail lo muestra en el banner", async () => {
      fetchMock.mockResolvedValueOnce(
        respuestaBackend(400, { detail: "La empresa está inactiva." }),
      );
      renderFormulario();

      completarCampos();
      await subirFoto("IMG_1034.jpg");
      fireEvent.click(screen.getByRole("button", { name: /crear ticket/i }));

      expect(await screen.findByText("La empresa está inactiva.")).toBeDefined();
    });
  });
});
