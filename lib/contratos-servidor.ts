import "server-only";

import { llamarBackend } from "./backend-servidor";
import {
  mapearContrato,
  type ContratoDTO,
  type EmpresaDTO,
} from "./contratos";
import type { Contrato } from "./datos/tipos";

export interface ConfiguracionCodigoContrato {
  codigoAutomatico: boolean;
  codigoPlantilla: string;
}

const PLANTILLA_POR_DEFECTO = "CT-{YYYY}-{SEQ:3}";

export async function obtenerConfiguracionCodigoContrato(): Promise<ConfiguracionCodigoContrato> {
  const respuesta = await llamarBackend("/api/contratos/configuracion/");

  if (!respuesta.ok) {
    return {
      codigoAutomatico: false,
      codigoPlantilla: PLANTILLA_POR_DEFECTO,
    };
  }

  const datos = (await respuesta.json()) as {
    codigo_automatico?: unknown;
    codigo_plantilla?: unknown;
  };

  return {
    codigoAutomatico: datos.codigo_automatico === true,
    codigoPlantilla:
      typeof datos.codigo_plantilla === "string" && datos.codigo_plantilla
        ? datos.codigo_plantilla
        : PLANTILLA_POR_DEFECTO,
  };
}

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
