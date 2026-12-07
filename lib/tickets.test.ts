import { describe, expect, test } from "vitest";
import {
  calcularDiasRestantes,
  construirQueryTickets,
  construirResumen,
  fechaISO,
  formatearFecha,
  formatearHora,
  formatearPromedioDias,
  formatearRelativo,
  mapearActuacion,
  mapearResumen,
  mapearTicket,
  mesesDelResumen,
  normalizarPagina,
  normalizarTamanoPagina,
  resumenActuacion,
  sumarDiasHabiles,
  type ActuacionDTO,
  type ActuacionRecienteDTO,
  type ResumenIndicadores,
  type TicketDTO,
} from "./tickets";

const dtoBase: TicketDTO = {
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

describe("formatearFecha", () => {
  test("formatea una fecha sin desfase por zona horaria", () => {
    expect(formatearFecha("2026-03-17")).toBe("17-03-2026");
  });

  test("formatea un datetime ISO en hora de Santiago", () => {
    expect(formatearFecha("2026-03-15T02:30:00Z")).toBe("14-03-2026");
  });
});

describe("formatearHora", () => {
  test("convierte el datetime a hora de Santiago", () => {
    expect(formatearHora("2026-03-15T02:30:00Z")).toBe("23:30");
  });
});

describe("calcularDiasRestantes", () => {
  test("cuenta días hábiles hacia adelante", () => {
    expect(calcularDiasRestantes("2026-10-07", new Date(2026, 8, 30))).toBe(5);
  });

  test("devuelve negativo cuando el vencimiento ya pasó", () => {
    expect(calcularDiasRestantes("2026-03-13", new Date(2026, 2, 16))).toBe(-1);
  });

  test("devuelve cero cuando vence hoy", () => {
    expect(calcularDiasRestantes("2026-03-16", new Date(2026, 2, 16))).toBe(0);
  });
});

describe("mapearTicket", () => {
  test("usa el permiso de participación del backend y falla cerrado si falta", () => {
    expect(mapearTicket({ ...dtoBase, puede_participar: true }).puedeParticipar).toBe(true);
    expect(mapearTicket({ ...dtoBase, puede_participar: false }).puedeParticipar).toBe(false);
    expect(mapearTicket(dtoBase).puedeParticipar).toBe(false);
  });

  test("traduce los campos anidados y calcula el vencimiento", () => {
    const ticket = mapearTicket(dtoBase, new Date(2026, 2, 16));

    expect(ticket.codigo).toBe("FIS-2026-0147");
    expect(ticket.numero).toBe(147);
    expect(ticket.empresa).toBe("Constructora Los Andes SpA");
    expect(ticket.supervisor).toBe("Patricia Muñoz");
    expect(ticket.creador).toBe("Carolina Vega");
    expect(ticket.creadorId).toBe(3);
    expect(ticket.fechaCreacion).toBe("14-03-2026");
    expect(ticket.horaCreacion).toBe("09:18");
    expect(ticket.fechaVencimiento).toBe("19-03-2026");
    expect(ticket.fechaCierre).toBeNull();
    expect(ticket.plazoDias).toBe(3);
    expect(ticket.diasRestantes).toBe(3);
    expect(ticket.contrato).toBe("CT-2024-018");
  });

  test("un ticket cerrado no muestra días restantes", () => {
    const ticket = mapearTicket(
      { ...dtoBase, estado: "CERRADO", fecha_cierre: "2026-03-18T20:00:00Z" },
      new Date(2026, 2, 16),
    );

    expect(ticket.diasRestantes).toBeNull();
    expect(ticket.fechaCierre).toBe("18-03-2026");
  });

  test("mapea las fotografías con nombre y URL", () => {
    const ticket = mapearTicket({
      ...dtoBase,
      fotos: [
        {
          id: 9,
          nombre_original: "IMG_1034.jpg",
          tamano: 1024,
          orden: 1,
          archivo: "http://127.0.0.1:8000/media/tickets/2026/03/IMG_1034.jpg",
        },
      ],
    });

    expect(ticket.fotos).toEqual([
      {
        id: 9,
        nombre: "IMG_1034.jpg",
        url: "http://127.0.0.1:8000/media/tickets/2026/03/IMG_1034.jpg",
      },
    ]);
  });

  test("sin fotografías deja la lista vacía", () => {
    expect(mapearTicket(dtoBase).fotos).toEqual([]);
  });

  test("mapea los antecedentes con nombre, tamaño y URL", () => {
    const ticket = mapearTicket({
      ...dtoBase,
      adjuntos: [
        {
          id: 12,
          nombre_original: "informe.pdf",
          tamano: 2048,
          orden: 1,
          tipo: "application/pdf",
          archivo: "/media/adjuntos/informe.pdf",
        },
      ],
    });

    expect(ticket.adjuntos).toEqual([
      {
        id: 12,
        nombre: "informe.pdf",
        tamano: 2048,
        url: "/media/adjuntos/informe.pdf",
      },
    ]);
  });

  test("sin antecedentes deja la lista vacía", () => {
    expect(mapearTicket(dtoBase).adjuntos).toEqual([]);
  });

  test("mapea el detalle del contrato asociado", () => {
    const ticket = mapearTicket({
      ...dtoBase,
      contrato_detalle: {
        codigo: "CT-2024-018",
        nombre: "Mejoramiento de vías",
        empresa_rut: "76.123.456-0",
        empresa_nombre: "Constructora Los Andes SpA",
        fecha_inicio: "2026-01-02",
        fecha_termino: "2026-12-31",
        dias_respuesta_ticket: 3,
        vigente: true,
        ordenes_compra: [
          { codigo: "OC-1", monto: 1500000, fecha: "2026-01-15" },
        ],
      },
    });

    expect(ticket.contratoDetalle).toEqual({
      codigo: "CT-2024-018",
      idLicitacion: "",
      nombre: "Mejoramiento de vías",
      rutEmpresa: "76.123.456-0",
      empresa: "Constructora Los Andes SpA",
      supervisoresEmpresa: [],
      fechaInicio: "02-01-2026",
      fechaTermino: "31-12-2026",
      fechaTerminoISO: "2026-12-31",
      pendiente: false,
      diaRespuestaTicket: 3,
      vigente: true,
      montoActual: null,
      ordenesCompra: [
        { codigo: "OC-1", monto: 1500000, fecha: "15-01-2026" },
      ],
      historialMontos: [],
    });
  });

  test("sin detalle del contrato deja el campo vacío", () => {
    expect(mapearTicket(dtoBase).contratoDetalle).toBeUndefined();
    expect(
      mapearTicket({ ...dtoBase, contrato_detalle: null }).contratoDetalle,
    ).toBeUndefined();
  });
});

describe("construirQueryTickets", () => {
  test("omite los filtros vacíos y arma la query", () => {
    expect(
      construirQueryTickets({
        codigo: "0099",
        empresa: "",
        area: "  ",
        page: 2,
      }),
    ).toBe("?codigo=0099&page=2");
  });

  test("sin filtros devuelve una cadena vacía", () => {
    expect(construirQueryTickets({})).toBe("");
  });
});

describe("normalizarPagina", () => {
  test("calcula el total de páginas y mapea los resultados", () => {
    const pagina = normalizarPagina(
      { count: 21, next: "url", previous: null, results: [dtoBase] },
      2,
      10,
      new Date(2026, 2, 16),
    );

    expect(pagina.total).toBe(21);
    expect(pagina.totalPaginas).toBe(3);
    expect(pagina.pagina).toBe(2);
    expect(pagina.tickets).toHaveLength(1);
    expect(pagina.tickets[0].codigo).toBe("FIS-2026-0147");
  });
});

describe("normalizarTamanoPagina", () => {
  test("acepta los tamaños ofrecidos como texto o número", () => {
    expect(normalizarTamanoPagina("50")).toBe(50);
    expect(normalizarTamanoPagina(100)).toBe(100);
  });

  test("cae al tamaño por defecto con valores ausentes o no ofrecidos", () => {
    expect(normalizarTamanoPagina("")).toBe(10);
    expect(normalizarTamanoPagina("80")).toBe(10);
    expect(normalizarTamanoPagina("abc")).toBe(10);
    expect(normalizarTamanoPagina(undefined)).toBe(10);
  });
});

describe("mesesDelResumen", () => {
  test("genera los últimos 9 meses con sus rangos de fecha", () => {
    const meses = mesesDelResumen(new Date(2026, 9, 5));

    expect(meses).toHaveLength(9);
    expect(meses[0]).toEqual({
      clave: "2026-02",
      etiqueta: "feb",
      desde: "2026-02-01",
      hasta: "2026-02-28",
    });
    expect(meses[8]).toEqual({
      clave: "2026-10",
      etiqueta: "oct",
      desde: "2026-10-01",
      hasta: "2026-10-31",
    });
  });

  test("cruza el cambio de año correctamente", () => {
    const meses = mesesDelResumen(new Date(2026, 0, 15));

    expect(meses[0].clave).toBe("2025-05");
    expect(meses[8].clave).toBe("2026-01");
  });
});

describe("construirResumen", () => {
  const indicadores: ResumenIndicadores = {
    total: 42,
    porEstado: {
      ABIERTO: 10,
      RESPONDIDO: 0,
      REQUIERE_NUEVA_SUBSANACION: 0,
      VENCIDO: 2,
      SUBSANADO_CONFORME: 0,
      CERRADO: 0,
    },
    vencidos: 3,
    respondidos: 20,
    tiempoRespuesta: { dias: 2.4, muestra: 20 },
    tiempoCierre: { dias: null, muestra: 0 },
  };

  test("agrega la serie mensual y los próximos vencimientos", () => {
    const resumen = construirResumen(
      indicadores,
      { "2026-10": 42 },
      [
        { ...dtoBase, codigo: "A", fecha_vencimiento: "2026-10-20" },
        { ...dtoBase, id: 2, codigo: "B", fecha_vencimiento: "2026-10-10" },
        {
          ...dtoBase,
          id: 3,
          codigo: "C",
          estado: "CERRADO",
          fecha_vencimiento: "2026-10-01",
        },
        { ...dtoBase, id: 4, codigo: "D", fecha_vencimiento: "2026-10-08" },
        {
          ...dtoBase,
          id: 5,
          codigo: "E",
          estado: "VENCIDO",
          fecha_vencimiento: "2026-10-01",
        },
      ],
      new Date(2026, 9, 5),
    );

    expect(resumen.total).toBe(42);
    expect(resumen.vencidos).toBe(3);
    expect(resumen.respondidos).toBe(20);
    expect(resumen.tiempoRespuesta.dias).toBe(2.4);
    expect(resumen.porMes[8]).toEqual({ mes: "oct", valor: 42 });
    expect(resumen.proximosVencer.map((t) => t.codigo)).toEqual([
      "E",
      "D",
      "B",
      "A",
    ]);
    // D vence en 3 días hábiles; E (vencido) y los cerrados no cuentan.
    expect(resumen.porVencer).toBe(1);
  });
});

describe("fechaISO y sumarDiasHabiles", () => {
  test("suma días hábiles sin contar el fin de semana", () => {
    const viernes = new Date(2026, 9, 9);
    expect(fechaISO(viernes)).toBe("2026-10-09");
    expect(sumarDiasHabiles(viernes, 3)).toBe("2026-10-14");
    expect(sumarDiasHabiles(viernes, 0)).toBe("2026-10-09");
  });
});

describe("mapearResumen y formatearPromedioDias", () => {
  test("completa los estados sin tickets y formatea los promedios", () => {
    const resumen = mapearResumen({
      total: 3,
      por_estado: { ABIERTO: 2 },
      vencidos: 1,
      respondidos: 1,
      tiempo_respuesta: { promedio_dias: 2.5, muestra: 1 },
      tiempo_cierre: { promedio_dias: null, muestra: 0 },
    });

    expect(resumen.porEstado.ABIERTO).toBe(2);
    expect(resumen.porEstado.CERRADO).toBe(0);
    expect(resumen.vencidos).toBe(1);
    expect(formatearPromedioDias(resumen.tiempoRespuesta)).toBe("2,5 días");
    expect(formatearPromedioDias(resumen.tiempoCierre)).toBe("Sin datos");
  });
});

const actuacionDTO: ActuacionDTO = {
  id: 10,
  tipo: "RESPUESTA",
  autor: {
    id: 2,
    nombre: "Patricia Muñoz",
    rut: "9.876.543-3",
    rol: "EMPRESA",
    empresa: "Constructora Los Andes SpA",
  },
  texto: "Se ejecutaron los trabajos.",
  estado_desde: "ABIERTO",
  estado_hasta: "RESPONDIDO",
  fecha_creacion: "2026-03-16T13:05:00Z",
  fotos: [
    {
      id: 5,
      nombre_original: "IMG_2041.jpg",
      tamano: 100,
      orden: 1,
      archivo: "/media/x.jpg",
    },
  ],
  adjuntos: [
    {
      id: 9,
      nombre_original: "informe.pdf",
      tamano: 2048,
      orden: 1,
      tipo: "application/pdf",
      archivo: "/media/adjuntos/informe.pdf",
    },
  ],
};

describe("mapearActuacion", () => {
  test("mapea una actuación a evento de bitácora", () => {
    const evento = mapearActuacion(actuacionDTO);

    expect(evento.autor).toBe("Patricia Muñoz");
    expect(evento.rol).toBe("Supervisor · Constructora Los Andes SpA");
    expect(evento.estadoDesde).toBe("ABIERTO");
    expect(evento.estadoHasta).toBe("RESPONDIDO");
    expect(evento.galeria?.[0].url).toBe("/media/x.jpg");
    expect(evento.adjuntos?.[0]).toEqual({
      id: 9,
      nombre: "informe.pdf",
      tamano: 2048,
      url: "/media/adjuntos/informe.pdf",
    });
  });

  test("usa Sistema cuando la actuación no tiene autor", () => {
    const evento = mapearActuacion({ ...actuacionDTO, autor: null });

    expect(evento.autor).toBe("Sistema");
    expect(evento.rol).toBe("Automático");
  });

  test("muestra el cargo en actuaciones municipales", () => {
    const evento = mapearActuacion({
      ...actuacionDTO,
      autor: { ...actuacionDTO.autor!, rol: "MUNICIPAL", cargo: "DIRECTOR" },
    });

    expect(evento.rol).toBe("Director");
  });

  test("usa 'Usuario municipal' si el cargo está vacío", () => {
    const evento = mapearActuacion({
      ...actuacionDTO,
      autor: { ...actuacionDTO.autor!, rol: "MUNICIPAL", cargo: "" },
    });

    expect(evento.rol).toBe("Usuario municipal");
  });
});

describe("mapearTicket con actuaciones", () => {
  test("incluye la bitácora y deriva la constancia de cierre", () => {
    const ticket = mapearTicket({
      ...dtoBase,
      estado: "CERRADO",
      fecha_cierre: "2026-03-16T17:45:00Z",
      actuaciones: [
        {
          ...actuacionDTO,
          id: 11,
          tipo: "CONFORMIDAD",
          texto: "Verificado.",
          estado_desde: "RESPONDIDO",
          estado_hasta: "SUBSANADO_CONFORME",
        },
        {
          ...actuacionDTO,
          id: 12,
          tipo: "CIERRE",
          texto: "Cierre final.",
          estado_desde: "SUBSANADO_CONFORME",
          estado_hasta: "CERRADO",
        },
      ],
    });

    expect(ticket.actuaciones).toHaveLength(2);
    expect(ticket.constanciaCierre?.quien).toBe("Patricia Muñoz");
    expect(ticket.constanciaCierre?.comentario).toBe("Cierre final.");
  });

  test("no deriva constancia si el ticket fue reabierto", () => {
    const ticket = mapearTicket({
      ...dtoBase,
      estado: "ABIERTO",
      fecha_cierre: null,
      actuaciones: [
        {
          ...actuacionDTO,
          id: 11,
          tipo: "CONFORMIDAD",
          estado_desde: "RESPONDIDO",
          estado_hasta: "SUBSANADO_CONFORME",
        },
        {
          ...actuacionDTO,
          id: 12,
          tipo: "CIERRE",
          estado_desde: "SUBSANADO_CONFORME",
          estado_hasta: "CERRADO",
        },
        {
          ...actuacionDTO,
          id: 13,
          tipo: "REAPERTURA",
          estado_desde: "CERRADO",
          estado_hasta: "ABIERTO",
        },
      ],
    });

    expect(ticket.constanciaCierre).toBeUndefined();
  });

  test("empareja el último cierre con su conformidad", () => {
    const primerRevisor = {
      ...actuacionDTO.autor!,
      id: 7,
      nombre: "Primer Revisor",
    };
    const segundoRevisor = {
      ...actuacionDTO.autor!,
      id: 8,
      nombre: "Segundo Revisor",
    };

    const ticket = mapearTicket({
      ...dtoBase,
      estado: "CERRADO",
      fecha_cierre: "2026-04-10T12:00:00Z",
      actuaciones: [
        { ...actuacionDTO, id: 11, tipo: "CONFORMIDAD", autor: primerRevisor, texto: "Primera.", estado_desde: "RESPONDIDO", estado_hasta: "SUBSANADO_CONFORME" },
        { ...actuacionDTO, id: 12, tipo: "CIERRE", autor: primerRevisor, texto: "Primer cierre.", estado_desde: "SUBSANADO_CONFORME", estado_hasta: "CERRADO" },
        { ...actuacionDTO, id: 13, tipo: "REAPERTURA", autor: primerRevisor, texto: "Reabro.", estado_desde: "CERRADO", estado_hasta: "ABIERTO" },
        { ...actuacionDTO, id: 14, tipo: "CONFORMIDAD", autor: segundoRevisor, texto: "Segunda.", estado_desde: "RESPONDIDO", estado_hasta: "SUBSANADO_CONFORME" },
        { ...actuacionDTO, id: 15, tipo: "CIERRE", autor: segundoRevisor, texto: "Segundo cierre.", estado_desde: "SUBSANADO_CONFORME", estado_hasta: "CERRADO" },
      ],
    });

    expect(ticket.constanciaCierre?.quien).toBe("Segundo Revisor");
    expect(ticket.constanciaCierre?.comentario).toBe("Segundo cierre.");
  });
});

describe("formatearRelativo", () => {
  const ahora = new Date("2026-03-16T15:00:00Z");

  test("minutos, horas y fecha absoluta", () => {
    expect(formatearRelativo("2026-03-16T14:50:00Z", ahora)).toBe("hace 10 min");
    expect(formatearRelativo("2026-03-16T12:00:00Z", ahora)).toBe("hace 3 h");
    expect(formatearRelativo("2026-03-10T12:00:00Z", ahora)).toContain(
      "10-03-2026",
    );
  });
});

describe("resumenActuacion", () => {
  const base: ActuacionRecienteDTO = {
    ...actuacionDTO,
    ticket: { codigo: "FIS-2026-0147", estado: "RESPONDIDO" },
  };

  test("usa el texto cuando existe", () => {
    expect(resumenActuacion(base)).toBe("Se ejecutaron los trabajos.");
  });

  test("usa el resumen por tipo cuando no hay texto", () => {
    expect(resumenActuacion({ ...base, texto: "" })).toBe(
      "La empresa registró su respuesta",
    );
  });
});


import {
  construirQueryDashboard,
  construirQueryReporte,
  etiquetaRango,
  fechaDesdePeriodo,
  filtrosTicketsDesdeDashboard,
  mesesDelRango,
  normalizarAlcance,
  normalizarPeriodo,
} from "./tickets";

describe("filtros del dashboard", () => {
  const hoy = new Date(2026, 9, 22); // 22 oct 2026

  test("normalizarPeriodo valida los periodos permitidos y cae a 30 por defecto", () => {
    expect(normalizarPeriodo("90")).toBe("90");
    expect(normalizarPeriodo("365")).toBe("365");
    expect(normalizarPeriodo("todo")).toBe("todo");
    expect(normalizarPeriodo("personalizado")).toBe("personalizado");
    expect(normalizarPeriodo("invalido")).toBe("30");
    expect(normalizarPeriodo(undefined)).toBe("30");
  });

  test("fechaDesdePeriodo calcula la fecha inicial o devuelve undefined en todo", () => {
    expect(fechaDesdePeriodo("30", hoy)).toBe("2026-09-22");
    expect(fechaDesdePeriodo("90", hoy)).toBe("2026-07-24");
    expect(fechaDesdePeriodo("todo", hoy)).toBeUndefined();
    expect(fechaDesdePeriodo("personalizado", hoy)).toBeUndefined();
  });

  test("filtrosTicketsDesdeDashboard traduce los criterios del dashboard", () => {
    expect(
      filtrosTicketsDesdeDashboard(
        {
          periodo: "90",
          empresa: "Constructora Los Andes SpA",
          area: "Obras Municipales",
          estado: "ABIERTO",
          supervisor: "Patricia Muñoz",
        },
        hoy,
      ),
    ).toEqual({
      fecha_desde: "2026-07-24",
      empresa: "Constructora Los Andes SpA",
      area: "Obras Municipales",
      estado: "ABIERTO",
      supervisor: "Patricia Muñoz",
    });
  });

  test("filtrosTicketsDesdeDashboard marca todo el periodo sin fechas", () => {
    expect(filtrosTicketsDesdeDashboard({ periodo: "todo" }, hoy)).toEqual({
      fecha_desde: undefined,
      fecha_hasta: undefined,
      todo: "1",
    });
  });

  test("filtrosTicketsDesdeDashboard usa el rango personalizado", () => {
    expect(
      filtrosTicketsDesdeDashboard(
        {
          periodo: "personalizado",
          desde: "2026-04-01",
          hasta: "2026-05-31",
        },
        hoy,
      ),
    ).toEqual({
      fecha_desde: "2026-04-01",
      fecha_hasta: "2026-05-31",
    });
    expect(
      filtrosTicketsDesdeDashboard(
        { periodo: "personalizado", desde: "no-es-fecha" },
        hoy,
      ),
    ).toEqual({ fecha_desde: undefined, fecha_hasta: undefined });
    expect(
      filtrosTicketsDesdeDashboard(
        { periodo: "personalizado", desde: "2026-02-30" },
        hoy,
      ),
    ).toEqual({ fecha_desde: undefined, fecha_hasta: undefined });
  });

  test("etiquetaRango describe el rango y tolera fechas incompletas", () => {
    expect(etiquetaRango("2026-04-01", "2026-05-31")).toBe(
      "01-04-2026 a 31-05-2026",
    );
    expect(etiquetaRango("2026-04-01")).toBe("Desde 01-04-2026");
    expect(etiquetaRango(undefined, "2026-05-31")).toBe("Hasta 31-05-2026");
    expect(etiquetaRango()).toBe("Rango personalizado");
  });

  test("mesesDelRango entrega los meses del rango consultado", () => {
    expect(mesesDelRango("2026-04-01", "2026-05-31", hoy)).toEqual([
      {
        clave: "2026-04",
        etiqueta: "abr",
        desde: "2026-04-01",
        hasta: "2026-04-30",
      },
      {
        clave: "2026-05",
        etiqueta: "may",
        desde: "2026-05-01",
        hasta: "2026-05-31",
      },
    ]);
    expect(mesesDelRango(undefined, undefined, hoy)).toHaveLength(9);
  });

  test("construirQueryDashboard omite valores por defecto y arma la query", () => {
    expect(construirQueryDashboard({ periodo: "30" })).toBe("");
    expect(
      construirQueryDashboard({
        periodo: "90",
        empresa: "Constructora Los Andes SpA",
        estado: "VENCIDO",
      }),
    ).toBe(
      "?periodo=90&empresa=Constructora+Los+Andes+SpA&estado=VENCIDO",
    );
    expect(
      construirQueryDashboard({
        periodo: "personalizado",
        desde: "2026-04-01",
        hasta: "2026-05-31",
      }),
    ).toBe("?periodo=personalizado&desde=2026-04-01&hasta=2026-05-31");
  });

  test("normalizarAlcance deja el resumen por defecto", () => {
    expect(normalizarAlcance("detalle")).toBe("detalle");
    expect(normalizarAlcance("resumen")).toBe("resumen");
    expect(normalizarAlcance("otra-cosa")).toBe("resumen");
    expect(normalizarAlcance(undefined)).toBe("resumen");
  });

  test("construirQueryReporte agrega el alcance solo en detalle", () => {
    expect(construirQueryReporte({})).toBe("");
    expect(construirQueryReporte({ estado: "ABIERTO" })).toBe(
      "?estado=ABIERTO",
    );
    expect(construirQueryReporte({}, "detalle")).toBe("?alcance=detalle");
    expect(construirQueryReporte({ estado: "ABIERTO" }, "detalle")).toBe(
      "?estado=ABIERTO&alcance=detalle",
    );
  });
});
