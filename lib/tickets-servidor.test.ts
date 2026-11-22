import { beforeEach, describe, expect, test, vi } from "vitest";

vi.mock("server-only", () => ({}));

const llamarBackend = vi.hoisted(() => vi.fn());
vi.mock("@/lib/backend-servidor", () => ({ llamarBackend }));

import type { ActuacionDTO, TicketDTO } from "./tickets";
import {
  listarTickets,
  obtenerBitacora,
  obtenerIndicadores,
  obtenerResumenTickets,
  obtenerTicket,
  obtenerTicketsDetallados,
} from "./tickets-servidor";

const dto: TicketDTO = {
  id: 1,
  codigo: "FIS-2026-0147",
  numero: 147,
  anio: 2026,
  estado: "ABIERTO",
  prioridad: "ALTA",
  empresa: { rut: "76.123.456-0", nombre: "Constructora Los Andes SpA" },
  contrato: "CT-2024-018",
  area: "Obras Municipales",
  supervisor: { id: 2, nombre: "Patricia Muñoz", rut: "9.876.543-3" },
  fecha_observacion: "2026-03-14T12:18:00Z",
  descripcion: "Fisuras longitudinales en la calzada.",
  plazo_dias: 3,
  fecha_vencimiento: "2026-03-19",
  fecha_creacion: "2026-03-14T12:18:00Z",
  fecha_cierre: null,
  direccion: "Av. Principal 1220",
  sector: "Centro",
  referencia: "Frente al estacionamiento",
  coordenadas: "-33.4421, -70.6534",
  creador: { id: 3, nombre: "Carolina Vega", rut: null },
};

function respuesta(status: number, cuerpo: unknown) {
  return {
    status,
    ok: status >= 200 && status < 300,
    json: async () => cuerpo,
  } as Response;
}

beforeEach(() => {
  llamarBackend.mockReset();
});

describe("listarTickets", () => {
  test("arma la query con los filtros y normaliza la página", async () => {
    llamarBackend.mockResolvedValue(
      respuesta(200, { count: 1, next: null, previous: null, results: [dto] }),
    );

    const pagina = await listarTickets({
      estado: "ABIERTO",
      page: 2,
      page_size: 10,
    });

    expect(llamarBackend).toHaveBeenCalledWith(
      "/api/tickets/?estado=ABIERTO&page=2&page_size=10",
    );
    expect(pagina.pagina).toBe(2);
    expect(pagina.total).toBe(1);
    expect(pagina.totalPaginas).toBe(1);
    expect(pagina.tickets[0].codigo).toBe("FIS-2026-0147");
  });

  test("lanza un error cuando el backend responde con error", async () => {
    llamarBackend.mockResolvedValue(
      respuesta(502, { error: "backend-no-disponible" }),
    );

    await expect(listarTickets()).rejects.toThrow();
  });
});

const resumenDTO = {
  total: 1234,
  por_estado: { ABIERTO: 206, CERRADO: 205 },
  vencidos: 17,
  respondidos: 400,
  tiempo_respuesta: { promedio_dias: 2.4, muestra: 400 },
  tiempo_cierre: { promedio_dias: 11.3, muestra: 300 },
};

describe("obtenerIndicadores", () => {
  test("consulta el resumen con los filtros activos", async () => {
    llamarBackend.mockResolvedValue(respuesta(200, resumenDTO));

    const indicadores = await obtenerIndicadores({
      empresa: "Constructora Los Andes SpA",
      estado: "ABIERTO",
    });

    expect(llamarBackend).toHaveBeenCalledWith(
      "/api/tickets/resumen/?empresa=Constructora+Los+Andes+SpA&estado=ABIERTO",
    );
    expect(indicadores.total).toBe(1234);
    expect(indicadores.porEstado.ABIERTO).toBe(206);
    expect(indicadores.porEstado.VENCIDO).toBe(0);
    expect(indicadores.vencidos).toBe(17);
    expect(indicadores.respondidos).toBe(400);
    expect(indicadores.tiempoRespuesta).toEqual({ dias: 2.4, muestra: 400 });
  });

  test("lanza un error cuando el backend responde con error", async () => {
    llamarBackend.mockResolvedValue(respuesta(502, { error: "x" }));

    await expect(obtenerIndicadores()).rejects.toThrow();
  });
});

describe("obtenerResumenTickets", () => {
  const hoy = new Date(2026, 9, 5);

  function paramsDe(ruta: string) {
    return new URLSearchParams(ruta.split("?")[1] ?? "");
  }

  function pagina(count: number, results: TicketDTO[] = []) {
    return { count, next: null, previous: null, results };
  }

  function responder(ruta: string) {
    if (ruta.startsWith("/api/tickets/resumen/")) {
      return respuesta(200, resumenDTO);
    }
    const params = paramsDe(ruta);
    if (params.get("page_size") === "1") {
      const octubre = params.get("fecha_desde") === "2026-10-01";
      return respuesta(200, pagina(octubre ? 1234 : 0));
    }
    return respuesta(200, pagina(0));
  }

  test("usa los indicadores de la API y agrega la serie mensual", async () => {
    llamarBackend.mockImplementation(async (ruta: string) => responder(ruta));

    const resumen = await obtenerResumenTickets(hoy);
    const llamadas = llamarBackend.mock.calls.map(([ruta]) => ruta as string);

    expect(resumen.total).toBe(1234);
    expect(resumen.porEstado.ABIERTO).toBe(206);
    expect(resumen.porEstado.CERRADO).toBe(205);
    expect(resumen.porEstado.VENCIDO).toBe(0);
    expect(resumen.vencidos).toBe(17);
    expect(resumen.respondidos).toBe(400);
    expect(resumen.tiempoRespuesta).toEqual({ dias: 2.4, muestra: 400 });
    expect(resumen.tiempoCierre).toEqual({ dias: 11.3, muestra: 300 });
    expect(resumen.porMes).toHaveLength(9);
    expect(resumen.porMes[0]).toEqual({ mes: "feb", valor: 0 });
    expect(resumen.porMes[8]).toEqual({ mes: "oct", valor: 1234 });
    expect(llamadas).toContain("/api/tickets/resumen/");
    expect(llamadas).toContain(
      "/api/tickets/?fecha_desde=2026-02-01&fecha_hasta=2026-02-28&page_size=1",
    );
  });

  test("recorre todas las páginas de vencidos para ordenar por vencimiento", async () => {
    const vencidoA: TicketDTO = {
      ...dto,
      id: 100,
      codigo: "FIS-2026-0100",
      estado: "VENCIDO",
      fecha_vencimiento: "2026-12-01",
    };
    const vencidoB: TicketDTO = {
      ...dto,
      id: 101,
      codigo: "FIS-2026-0101",
      estado: "VENCIDO",
      fecha_vencimiento: "2026-09-01",
    };

    llamarBackend.mockImplementation(async (ruta: string) => {
      if (ruta.startsWith("/api/tickets/resumen/")) {
        return respuesta(200, resumenDTO);
      }
      const params = paramsDe(ruta);
      if (params.get("page_size") === "1") {
        return respuesta(200, pagina(0));
      }

      if (params.get("estado") === "VENCIDO") {
        const nroPagina = Number(params.get("page") ?? 1);
        return respuesta(
          200,
          {
            count: 201,
            next: null,
            previous: null,
            results: nroPagina === 1 ? [vencidoA] : [vencidoB],
          },
        );
      }

      return respuesta(200, pagina(0));
    });

    const resumen = await obtenerResumenTickets(hoy);
    const llamadas = llamarBackend.mock.calls.map(([ruta]) => ruta as string);

    expect(resumen.proximosVencer.map((t) => t.codigo)).toEqual([
      "FIS-2026-0101",
      "FIS-2026-0100",
    ]);
    expect(llamadas).toContain("/api/tickets/?estado=VENCIDO&page=2&page_size=200");
  });

  test("propaga los filtros del dashboard al resumen y a los conteos", async () => {
    llamarBackend.mockImplementation(async (ruta: string) => responder(ruta));

    await obtenerResumenTickets(
      { empresa: "Constructora Los Andes SpA", estado: "ABIERTO" },
      hoy,
    );
    const llamadas = llamarBackend.mock.calls.map(([ruta]) => ruta as string);

    expect(llamadas).toContain(
      "/api/tickets/resumen/?empresa=Constructora+Los+Andes+SpA&estado=ABIERTO",
    );
    expect(llamadas).toContain(
      "/api/tickets/?empresa=Constructora+Los+Andes+SpA&estado=ABIERTO&page_size=200",
    );
  });

  test("propaga todo el periodo al resumen sin fechas", async () => {
    llamarBackend.mockImplementation(async (ruta: string) => responder(ruta));

    await obtenerResumenTickets({ todo: "1" }, hoy);
    const llamadas = llamarBackend.mock.calls.map(([ruta]) => ruta as string);

    expect(llamadas).toContain("/api/tickets/resumen/?todo=1");
  });

  test("acota la serie mensual al rango personalizado", async () => {
    llamarBackend.mockImplementation(async (ruta: string) => responder(ruta));

    const resumen = await obtenerResumenTickets(
      { fecha_desde: "2026-04-01", fecha_hasta: "2026-05-31" },
      hoy,
      { mesesDelRango: true },
    );
    const llamadas = llamarBackend.mock.calls.map(([ruta]) => ruta as string);

    expect(resumen.porMes).toEqual([
      { mes: "abr", valor: 0 },
      { mes: "may", valor: 0 },
    ]);
    expect(llamadas).toContain(
      "/api/tickets/resumen/?fecha_desde=2026-04-01&fecha_hasta=2026-05-31",
    );
    expect(llamadas).toContain(
      "/api/tickets/?fecha_desde=2026-04-01&fecha_hasta=2026-04-30&page_size=1",
    );
    expect(llamadas).toContain(
      "/api/tickets/?fecha_desde=2026-05-01&fecha_hasta=2026-05-31&page_size=1",
    );
  });

  test("lanza un error cuando el backend responde con error", async () => {
    llamarBackend.mockResolvedValue(respuesta(502, { error: "x" }));

    await expect(obtenerResumenTickets(hoy)).rejects.toThrow();
  });
});

describe("obtenerTicket", () => {
  test("devuelve null cuando el ticket no existe", async () => {
    llamarBackend.mockResolvedValue(
      respuesta(404, { detail: "No encontrado." }),
    );

    expect(await obtenerTicket("FIS-2026-9999")).toBeNull();
  });

  test("mapea el ticket solicitado", async () => {
    llamarBackend.mockResolvedValue(respuesta(200, dto));

    const ticket = await obtenerTicket("FIS-2026-0147");

    expect(llamarBackend).toHaveBeenCalledWith("/api/tickets/FIS-2026-0147/");
    expect(ticket?.codigo).toBe("FIS-2026-0147");
    expect(ticket?.empresa).toBe("Constructora Los Andes SpA");
  });

  test("lanza un error ante fallas distintas de 404", async () => {
    llamarBackend.mockResolvedValue(respuesta(502, { error: "x" }));

    await expect(obtenerTicket("FIS-2026-0147")).rejects.toThrow();
  });
});

const actuacion: ActuacionDTO = {
  id: 10,
  tipo: "COMENTARIO",
  autor: {
    id: 3,
    nombre: "Carolina Vega",
    rut: null,
    rol: "MUNICIPAL",
    cargo: "INSPECTOR",
    empresa: null,
  },
  texto: "Nota de seguimiento.",
  estado_desde: "",
  estado_hasta: "",
  fecha_creacion: "2026-03-15T10:00:00Z",
  fotos: [],
};

describe("obtenerBitacora", () => {
  test("devuelve las actuaciones mapeadas y el estado del ticket", async () => {
    llamarBackend.mockResolvedValue(
      respuesta(200, { ...dto, actuaciones: [actuacion] }),
    );

    const bitacora = await obtenerBitacora("FIS-2026-0147");

    expect(llamarBackend).toHaveBeenCalledWith("/api/tickets/FIS-2026-0147/");
    expect(bitacora?.estado).toBe("ABIERTO");
    expect(bitacora?.actuaciones).toHaveLength(1);
    expect(bitacora?.actuaciones[0].id).toBe(10);
    expect(bitacora?.actuaciones[0].tipo).toBe("COMENTARIO");
    expect(bitacora?.actuaciones[0].texto).toBe("Nota de seguimiento.");
  });

  test("devuelve una lista vacía si el ticket no tiene actuaciones", async () => {
    llamarBackend.mockResolvedValue(respuesta(200, dto));

    expect(await obtenerBitacora("FIS-2026-0147")).toEqual({
      actuaciones: [],
      estado: "ABIERTO",
    });
  });

  test("devuelve null cuando el ticket no existe", async () => {
    llamarBackend.mockResolvedValue(
      respuesta(404, { detail: "No encontrado." }),
    );

    expect(await obtenerBitacora("FIS-2026-9999")).toBeNull();
  });

  test("lanza un error ante fallas distintas de 404", async () => {
    llamarBackend.mockResolvedValue(respuesta(502, { error: "x" }));

    await expect(obtenerBitacora("FIS-2026-0147")).rejects.toThrow();
  });
});

describe("obtenerTicketsDetallados", () => {
  test("pide el reporte con los filtros, el tamaño de página y el alcance", async () => {
    llamarBackend.mockResolvedValue(
      respuesta(200, { count: 1, next: null, previous: null, results: [dto] }),
    );

    await obtenerTicketsDetallados(
      { empresa: "Constructora Los Andes SpA", estado: "ABIERTO" },
      "detalle",
    );

    expect(llamarBackend).toHaveBeenCalledWith(
      "/api/tickets/reporte/?empresa=Constructora+Los+Andes+SpA&estado=ABIERTO&page=1&page_size=50&alcance=detalle",
    );
  });

  test("usa el detalle completo que trae el reporte", async () => {
    llamarBackend.mockResolvedValue(
      respuesta(200, {
        count: 1,
        next: null,
        previous: null,
        results: [{ ...dto, actuaciones: [actuacion] }],
      }),
    );

    const resultado = await obtenerTicketsDetallados({ estado: "ABIERTO" });

    expect(llamarBackend).toHaveBeenCalledTimes(1);
    expect(resultado.dtos).toHaveLength(1);
    expect(resultado.tickets).toHaveLength(1);
    expect(resultado.tickets[0].actuaciones).toHaveLength(1);
  });

  test("en alcance resumen no pide el detalle de cada ticket", async () => {
    llamarBackend.mockResolvedValue(
      respuesta(200, { count: 1, next: null, previous: null, results: [dto] }),
    );

    const resultado = await obtenerTicketsDetallados(
      { estado: "ABIERTO" },
      "resumen",
    );

    expect(llamarBackend).toHaveBeenCalledTimes(1);
    expect(resultado.tickets).toHaveLength(1);
    expect(resultado.tickets[0].codigo).toBe(dto.codigo);
    expect(resultado.tickets[0].fotos).toEqual([]);
    expect(resultado.tickets[0].actuaciones).toEqual([]);
  });

  test("recorre todas las páginas del reporte", async () => {
    llamarBackend.mockResolvedValueOnce(
      respuesta(200, {
        count: 3,
        next: "http://backend/api/tickets/reporte/?page=2",
        previous: null,
        results: [
          { ...dto, codigo: "FIS-2026-0001" },
          { ...dto, codigo: "FIS-2026-0002" },
        ],
      }),
    );
    llamarBackend.mockResolvedValueOnce(
      respuesta(200, {
        count: 3,
        next: null,
        previous: "http://backend/api/tickets/reporte/?page=1",
        results: [{ ...dto, codigo: "FIS-2026-0003" }],
      }),
    );

    const resultado = await obtenerTicketsDetallados({}, "detalle");

    expect(llamarBackend).toHaveBeenCalledTimes(2);
    expect(llamarBackend).toHaveBeenLastCalledWith(
      "/api/tickets/reporte/?page=2&page_size=50&alcance=detalle",
    );
    expect(resultado.tickets.map((ticket) => ticket.codigo)).toEqual([
      "FIS-2026-0001",
      "FIS-2026-0002",
      "FIS-2026-0003",
    ]);
  });

  test("lanza un error si una página del reporte falla", async () => {
    llamarBackend.mockResolvedValue(respuesta(500, { detail: "Error interno." }));

    await expect(obtenerTicketsDetallados({}, "detalle")).rejects.toThrow(
      "No se pudo generar el reporte (500).",
    );
  });
});
