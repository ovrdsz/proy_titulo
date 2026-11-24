import { describe, expect, it } from "vitest";

import {
  construirQueryAuditoria,
  etiquetaUsuarioAuditoria,
  urlExportarAuditoria,
  type RegistroAuditoria,
} from "./auditoria";

const registroBase: RegistroAuditoria = {
  id: 1,
  created_at: "2026-11-23T10:00:00-0300",
  usuario: null,
  usuario_nombre: "",
  usuario_rol: "",
  usuario_rol_label: "",
  accion: "ver_ticket_publico",
  accion_label: "Consultó un ticket por enlace público",
  entidad: "Ticket",
  entidad_id: "FIS-2026-0001",
  detalle: "",
  metodo: "GET",
  ruta: "/api/consulta/token/",
  estado_http: 200,
};

describe("construirQueryAuditoria", () => {
  it("omite valores vacíos y codifica los filtros", () => {
    expect(
      construirQueryAuditoria({ q: "Admin Test", accion: "", page: 2 }),
    ).toBe("?q=Admin+Test&page=2");
  });
});

describe("urlExportarAuditoria", () => {
  it("exporta con los filtros, sin paginación", () => {
    expect(
      urlExportarAuditoria({ q: "usuario", page: 3, page_size: 50 }),
    ).toBe("/api/admin/auditoria/exportar?q=usuario");
  });
});

describe("etiquetaUsuarioAuditoria", () => {
  it("distingue accesos públicos de acciones del sistema", () => {
    expect(etiquetaUsuarioAuditoria(registroBase)).toBe("Acceso público");
    expect(
      etiquetaUsuarioAuditoria({
        ...registroBase,
        accion: "ver_ticket",
      }),
    ).toBe("Sistema");
  });
});
