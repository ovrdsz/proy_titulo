import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import { datosVacios, type BorradorDTO } from "./borradores";
import {
  BorradorEliminado,
  materializarBorrador,
  sincronizarBorrador,
} from "./borradores-cliente";
import type { BorradorLocal } from "./borradores-local";

const fetchMock = vi.fn();

function respuesta(status: number, cuerpo: unknown, blob?: Blob) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => cuerpo,
    blob: async () => blob ?? new Blob(["archivo"]),
  } as Response;
}

function local(parcial: Partial<BorradorLocal> = {}): BorradorLocal {
  return {
    id: "local-1",
    remoteId: null,
    version: 0,
    datos: { ...datosVacios("NORMAL"), descripcion: "Fisuras." },
    fotos: [],
    adjuntos: [],
    fotosQuitar: [],
    adjuntosQuitar: [],
    actualizadoEn: "2026-10-28T10:00:00.000Z",
    pendiente: true,
    eliminado: false,
    ...parcial,
  };
}

function dto(parcial: Partial<BorradorDTO> = {}): BorradorDTO {
  return {
    id: "srv-1",
    datos: { ...datosVacios("NORMAL"), descripcion: "Fisuras." },
    version: 1,
    fecha_actualizacion: "2026-10-28T10:00:00.000Z",
    fotos: [],
    adjuntos: [],
    ...parcial,
  };
}

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
  fetchMock.mockReset();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("sincronizarBorrador", () => {
  test("crea el borrador y sube sus archivos pendientes", async () => {
    const foto = new File(["foto"], "foto.png", { type: "image/png" });
    const adjunto = new File(["pdf"], "informe.pdf", {
      type: "application/pdf",
    });
    fetchMock
      .mockResolvedValueOnce(respuesta(201, dto()))
      .mockResolvedValueOnce(
        respuesta(201, {
          id: 10,
          nombre_original: "foto.png",
          tamano: 4,
          orden: 1,
          archivo: "/media/foto.png",
        }),
      )
      .mockResolvedValueOnce(
        respuesta(201, {
          id: 20,
          nombre_original: "informe.pdf",
          tamano: 3,
          tipo: "application/pdf",
          orden: 1,
          archivo: "/media/informe.pdf",
        }),
      );

    const resultado = await sincronizarBorrador(
      local({
        fotos: [
          {
            id: "foto-local",
            nombre: "foto.png",
            tamano: 4,
            archivo: foto,
          },
        ],
        adjuntos: [
          {
            id: "adjunto-local",
            nombre: "informe.pdf",
            tamano: 3,
            archivo: adjunto,
          },
        ],
      }),
    );

    expect(resultado.conflicto).toBeUndefined();
    expect(resultado.borrador.remoteId).toBe("srv-1");
    expect(resultado.borrador.version).toBe(1);
    expect(resultado.borrador.fotos[0].remoteId).toBe(10);
    expect(resultado.borrador.adjuntos[0].remoteId).toBe(20);
    expect(resultado.borrador.pendiente).toBe(false);
    expect(fetchMock.mock.calls[0][0]).toBe("/api/borradores");
    expect(fetchMock.mock.calls[1][0]).toBe("/api/borradores/srv-1/fotos");
    expect(fetchMock.mock.calls[2][0]).toBe(
      "/api/borradores/srv-1/adjuntos",
    );
  });

  test("envía la versión y actualiza la respuesta", async () => {
    fetchMock.mockResolvedValueOnce(respuesta(200, dto({ version: 3 })));

    const resultado = await sincronizarBorrador(
      local({ remoteId: "srv-1", version: 2, pendiente: true }),
    );

    expect(resultado.borrador.version).toBe(3);
    const [, init] = fetchMock.mock.calls[0];
    expect(init.method).toBe("PATCH");
    expect(JSON.parse(init.body)).toMatchObject({ version: 2, forzar: false });
  });

  test("devuelve el conflicto sin pisar la copia local", async () => {
    const remoto = dto({
      version: 5,
      datos: { ...datosVacios(), descripcion: "Versión de otro equipo." },
    });
    fetchMock.mockResolvedValueOnce(
      respuesta(409, {
        detail: "El borrador cambió en otro equipo.",
        borrador: remoto,
      }),
    );

    const resultado = await sincronizarBorrador(
      local({ remoteId: "srv-1", version: 2 }),
    );

    expect(resultado.conflicto?.borrador.version).toBe(5);
    expect(resultado.borrador.version).toBe(2);
  });

  test("avisa cuando el borrador ya no existe en el servidor", async () => {
    fetchMock.mockResolvedValueOnce(respuesta(404, { detail: "No encontrado" }));

    await expect(
      sincronizarBorrador(local({ remoteId: "srv-1", version: 2 })),
    ).rejects.toBeInstanceOf(BorradorEliminado);
  });

  test("conserva el id remoto si falla la subida de una foto", async () => {
    fetchMock
      .mockResolvedValueOnce(respuesta(201, dto()))
      .mockResolvedValueOnce(respuesta(502, { error: "backend-no-disponible" }));

    await expect(
      sincronizarBorrador(
        local({
          fotos: [
            {
              id: "foto-local",
              nombre: "foto.png",
              tamano: 4,
              archivo: new File(["foto"], "foto.png", { type: "image/png" }),
            },
          ],
        }),
      ),
    ).rejects.toMatchObject({
      borrador: {
        remoteId: "srv-1",
        version: 1,
        pendiente: true,
      },
    });
  });

  test("elimina en el servidor las fotos que ya no están", async () => {
    fetchMock
      .mockResolvedValueOnce(respuesta(200, dto({ version: 2 })))
      .mockResolvedValueOnce(respuesta(204, null));

    const resultado = await sincronizarBorrador(
      local({
        remoteId: "srv-1",
        version: 1,
        fotosQuitar: [7],
        pendiente: true,
      }),
    );

    expect(fetchMock.mock.calls[1][0]).toBe("/api/borradores/srv-1/fotos/7");
    expect(resultado.borrador.fotosQuitar).toEqual([]);
  });
});

describe("materializarBorrador", () => {
  test("descarga las fotos y conserva sus identificadores remotos", async () => {
    fetchMock.mockResolvedValueOnce(
      respuesta(200, null, new Blob(["foto"], { type: "image/png" })),
    );

    const materializado = await materializarBorrador(
      dto({
        fotos: [
          {
            id: 10,
            nombre_original: "foto.png",
            tamano: 4,
            orden: 1,
            archivo: "/media/foto.png",
          },
        ],
      }),
    );

    expect(materializado.fotos[0].remoteId).toBe(10);
    expect(materializado.fotos[0].archivo.name).toBe("foto.png");
    expect(materializado.remoteId).toBe("srv-1");
  });
});
