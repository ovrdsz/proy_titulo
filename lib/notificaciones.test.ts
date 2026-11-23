import { describe, expect, test } from "vitest";

import {
  PUNTO_NOTIFICACION,
  anexarPagina,
  formatearContador,
  fusionarPrimeraPagina,
  mapearNotificacion,
  resumirNotificaciones,
  type NotificacionDTO,
  type NotificacionResumen,
  type PaginaNotificacionesDTO,
} from "./notificaciones";

const AHORA = new Date("2026-03-16T15:00:00Z");

function dto(parcial: Partial<NotificacionDTO> = {}): NotificacionDTO {
  return {
    id: 1,
    tipo: "RESPUESTA",
    texto: "El supervisor respondió el ticket FIS-2026-0147.",
    leida: false,
    fecha_creacion: "2026-03-16T14:50:00Z",
    ticket: { codigo: "FIS-2026-0147", estado: "RESPONDIDO" },
    ...parcial,
  };
}

describe("mapearNotificacion", () => {
  test("extrae el código del ticket y el tiempo relativo", () => {
    const resumen = mapearNotificacion(dto(), AHORA);

    expect(resumen).toEqual({
      id: 1,
      tipo: "RESPUESTA",
      codigo: "FIS-2026-0147",
      href: "/tickets/FIS-2026-0147",
      texto: "El supervisor respondió el ticket FIS-2026-0147.",
      leida: false,
      cuando: "hace 10 min",
    });
  });

  test("enlaza los avisos de contrato a su detalle", () => {
    const resumen = mapearNotificacion(
      dto({
        tipo: "POR_VENCER_CONTRATO",
        ticket: null,
        contrato: { codigo: "CT-2026-001", nombre: "Mantención de vías" },
      }),
      AHORA,
    );

    expect(resumen.codigo).toBe("CT-2026-001");
    expect(resumen.href).toBe("/contratos/CT-2026-001");
  });
});

describe("resumirNotificaciones", () => {
  test("expone el contador de no leídas y mapea los resultados", () => {
    const pagina: PaginaNotificacionesDTO = {
      count: 2,
      next: null,
      previous: null,
      no_leidas: 1,
      results: [dto(), dto({ id: 2, leida: true, tipo: "CREACION" })],
    };

    const resumen = resumirNotificaciones(pagina, AHORA);

    expect(resumen.noLeidas).toBe(1);
    expect(resumen.total).toBe(2);
    expect(resumen.notificaciones).toHaveLength(2);
    expect(resumen.notificaciones[0].codigo).toBe("FIS-2026-0147");
    expect(resumen.notificaciones[1].tipo).toBe("CREACION");
  });
});

function notificacion(id: number): NotificacionResumen {
  return {
    id,
    tipo: "RESPUESTA",
    codigo: `FIS-2026-${String(id).padStart(4, "0")}`,
    href: `/tickets/FIS-2026-${String(id).padStart(4, "0")}`,
    texto: `Notificación ${id}`,
    leida: false,
    cuando: "hace 1 min",
  };
}

describe("fusionarPrimeraPagina", () => {
  test("refresca el estado de la primera página y conserva el resto", () => {
    const actuales = [notificacion(1), notificacion(2), notificacion(3)];
    const nuevas = [{ ...notificacion(1), leida: true }, notificacion(4)];

    const resultado = fusionarPrimeraPagina(actuales, nuevas);

    expect(resultado.map((n) => n.id)).toEqual([1, 4, 2, 3]);
    expect(resultado[0].leida).toBe(true);
  });
});

describe("anexarPagina", () => {
  test("anexa la página nueva sin duplicar las ya cargadas", () => {
    const actuales = [notificacion(1), notificacion(2)];
    const nuevas = [notificacion(2), notificacion(3)];

    const resultado = anexarPagina(actuales, nuevas);

    expect(resultado.map((n) => n.id)).toEqual([1, 2, 3]);
  });
});

describe("PUNTO_NOTIFICACION", () => {
  test("define un color para cada tipo de notificación", () => {
    expect(Object.keys(PUNTO_NOTIFICACION).sort()).toEqual([
      "ACTUALIZACION_CONTRATO",
      "CIERRE",
      "COMENTARIO",
      "CONFORMIDAD",
      "CREACION",
      "EDICION",
      "POR_VENCER_CONTRATO",
      "REAPERTURA",
      "RESPUESTA",
      "SOLICITUD_SUBSANACION",
      "VENCIMIENTO",
      "VENCIMIENTO_CONTRATO",
    ]);
  });
});

describe("formatearContador", () => {
  test("sin notificaciones no muestra nada", () => {
    expect(formatearContador(0)).toBe("");
  });

  test("hasta nueve muestra el número", () => {
    expect(formatearContador(3)).toBe("3");
  });

  test("más de nueve muestra 9+", () => {
    expect(formatearContador(12)).toBe("9+");
  });
});
