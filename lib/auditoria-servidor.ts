import "server-only";

import {
  construirQueryAuditoria,
  TAMANO_AUDITORIA,
  type FiltrosAuditoria,
  type PaginaAuditoria,
  type RegistroAuditoria,
} from "./auditoria";
import { llamarBackend } from "./backend-servidor";

export async function listarAuditoria(
  filtros: FiltrosAuditoria = {},
): Promise<PaginaAuditoria> {
  const pagina = Math.max(1, Number(filtros.page) || 1);
  const respuesta = await llamarBackend(
    `/api/auditoria/${construirQueryAuditoria({
      ...filtros,
      page: pagina,
      page_size: TAMANO_AUDITORIA,
    })}`,
  );

  if (!respuesta.ok) {
    throw new Error(`No se pudo cargar la auditoría (${respuesta.status}).`);
  }

  const dto = (await respuesta.json()) as {
    count: number;
    results: RegistroAuditoria[];
  };
  const total = dto.count ?? 0;

  return {
    registros: dto.results ?? [],
    total,
    pagina,
    totalPaginas: Math.max(1, Math.ceil(total / TAMANO_AUDITORIA)),
  };
}
