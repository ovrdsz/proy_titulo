import { describe, expect, test } from "vitest";

import {
  contarEstadosMapa,
  esUbicado,
  filtrarTicketsMapa,
  ticketsSinUbicacion,
  type TicketMapa,
} from "./mapa-tickets";

function ticket(parcial: Partial<TicketMapa> = {}): TicketMapa {
  return {
    codigo: "T-1042",
    empresa: "Constructora Bío Bío SpA",
    area: "Obras Municipales",
    estado: "ABIERTO",
    prioridad: "ALTA",
    sector: "Centro",
    direccion: "Frente a Plaza de Armas",
    diasRestantes: 5,
    latitud: -37.5,
    longitud: -72.67,
    ...parcial,
  };
}

describe("filtrarTicketsMapa", () => {
  test("sin filtros devuelve todos los tickets", () => {
    const tickets = [ticket(), ticket({ codigo: "T-1050" })];
    expect(filtrarTicketsMapa(tickets)).toHaveLength(2);
  });

  test("filtra por estado exacto", () => {
    const tickets = [
      ticket(),
      ticket({ codigo: "T-1050", estado: "VENCIDO" }),
      ticket({ codigo: "T-1051", estado: "VENCIDO" }),
    ];
    expect(filtrarTicketsMapa(tickets, { estado: "VENCIDO" })).toHaveLength(2);
    expect(filtrarTicketsMapa(tickets, { estado: "CERRADO" })).toHaveLength(0);
  });

  test("busca por código, empresa, dirección o sector sin distinguir mayúsculas", () => {
    const tickets = [
      ticket(),
      ticket({
        codigo: "T-1050",
        empresa: "Riego y Ruta SpA",
        direccion: "Camino a Negrete km 8",
        sector: "Sector rural",
      }),
    ];

    expect(filtrarTicketsMapa(tickets, { busqueda: "t-1050" })).toHaveLength(1);
    expect(filtrarTicketsMapa(tickets, { busqueda: "cochrane" })).toHaveLength(0);
    expect(filtrarTicketsMapa(tickets, { busqueda: "negrete" })).toHaveLength(1);
    expect(filtrarTicketsMapa(tickets, { busqueda: "RURAL" })).toHaveLength(1);
    expect(filtrarTicketsMapa(tickets, { busqueda: "  plaza  " })).toHaveLength(
      1,
    );
  });

  test("combina estado y búsqueda", () => {
    const tickets = [
      ticket(),
      ticket({ codigo: "T-1050", estado: "VENCIDO" }),
      ticket({
        codigo: "T-1051",
        estado: "VENCIDO",
        empresa: "Riego y Ruta SpA",
      }),
    ];
    expect(
      filtrarTicketsMapa(tickets, { estado: "VENCIDO", busqueda: "riego" }),
    ).toHaveLength(1);
  });
});

describe("contarEstadosMapa", () => {
  test("completa en cero los estados sin tickets", () => {
    const conteo = contarEstadosMapa([
      ticket(),
      ticket({ codigo: "T-1050", estado: "VENCIDO" }),
    ]);

    expect(conteo.ABIERTO).toBe(1);
    expect(conteo.VENCIDO).toBe(1);
    expect(conteo.CERRADO).toBe(0);
    expect(Object.keys(conteo)).toHaveLength(6);
  });
});

describe("ubicación", () => {
  test("distingue tickets con y sin coordenadas", () => {
    expect(esUbicado(ticket())).toBe(true);
    expect(esUbicado(ticket({ latitud: null }))).toBe(false);
    expect(esUbicado(ticket({ longitud: null }))).toBe(false);
    expect(esUbicado(ticket({ latitud: 0, longitud: 0 }))).toBe(true);
  });

  test("lista los tickets que no se pueden mostrar en el mapa", () => {
    const sinCoordenadas = ticketsSinUbicacion([
      ticket(),
      ticket({ codigo: "T-1050", latitud: null, longitud: null }),
    ]);
    expect(sinCoordenadas.map((item) => item.codigo)).toEqual(["T-1050"]);
  });
});
