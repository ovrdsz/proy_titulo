import "server-only";

import { llamarBackend } from "./backend-servidor";
import {
  mapearContrato,
  type ContratoDTO,
  type EmpresaDTO,
} from "./contratos";
import type { Contrato } from "./datos/tipos";

export async function listarContratos(): Promise<Contrato[]> {
  const respuesta = await llamarBackend("/api/contratos/");

  if (!respuesta.ok) {
    throw new Error(
      `No se pudo listar los contratos (${respuesta.status}).`,
    );
  }

  const dtos = (await respuesta.json()) as ContratoDTO[];
  return dtos.map(mapearContrato);
}

export async function obtenerContrato(
  codigo: string,
): Promise<Contrato | null> {
  const respuesta = await llamarBackend(
    `/api/contratos/${encodeURIComponent(codigo)}/`,
  );

  if (respuesta.status === 404) return null;

  if (!respuesta.ok) {
    throw new Error(
      `No se pudo obtener el contrato ${codigo} (${respuesta.status}).`,
    );
  }

  return mapearContrato((await respuesta.json()) as ContratoDTO);
}

export async function listarEmpresas(): Promise<EmpresaDTO[]> {
  const respuesta = await llamarBackend("/api/auth/empresas/");

  if (!respuesta.ok) {
    throw new Error(
      `No se pudo listar las empresas (${respuesta.status}).`,
    );
  }

  return (await respuesta.json()) as EmpresaDTO[];
}
