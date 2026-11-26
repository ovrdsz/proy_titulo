import "server-only";

import type {
  AreaAdmin,
  DatosAdmin,
  DestinatarioAdmin,
  EmpresaAdmin,
  PrioridadAdmin,
  UsuarioAdmin,
} from "./admin";
import { llamarBackend } from "./backend-servidor";

async function listar<T>(ruta: string): Promise<T[]> {
  const respuesta = await llamarBackend(ruta);
  if (!respuesta.ok) {
    throw new Error(`No se pudo cargar ${ruta} (${respuesta.status}).`);
  }
  return (await respuesta.json()) as T[];
}

export async function listarAreas(): Promise<AreaAdmin[]> {
  return listar<AreaAdmin>("/api/configuracion/areas/");
}

export async function listarPrioridades(): Promise<PrioridadAdmin[]> {
  return listar<PrioridadAdmin>("/api/configuracion/prioridades/");
}

export async function listarDestinatarios(): Promise<DestinatarioAdmin[]> {
  return listar<DestinatarioAdmin>("/api/configuracion/destinatarios/");
}

export async function listarEmpresasAdmin(): Promise<EmpresaAdmin[]> {
  return listar<EmpresaAdmin>("/api/configuracion/admin/empresas/");
}

export async function listarUsuariosAdmin(): Promise<UsuarioAdmin[]> {
  return listar<UsuarioAdmin>("/api/configuracion/admin/usuarios/");
}

export interface Supervisor {
  id: number;
  nombre: string;
  rut: string | null;
  empresa_rut: string;
}

export async function listarSupervisores(): Promise<Supervisor[]> {
  return listar<Supervisor>("/api/auth/supervisores/");
}

export interface Inspector {
  id: number;
  nombre: string;
  areas: string[];
}

export async function listarInspectores(): Promise<Inspector[]> {
  return listar<Inspector>("/api/auth/inspectores/");
}

export async function listarSupervisoresRespuesta(): Promise<{ id: number; nombre: string; rut: string | null }[]> {
  return listar("/api/supervisores-respuesta/");
}

export async function cargarAdmin(
  soloCatalogosBasicos = false,
): Promise<DatosAdmin> {
  const [areas, empresas, usuarios] = await Promise.all([
    listarAreas(),
    listarEmpresasAdmin(),
    listarUsuariosAdmin(),
  ]);

  if (soloCatalogosBasicos) {
    return {
      areas,
      prioridades: [],
      destinatarios: [],
      empresas,
      usuarios,
    };
  }

  const [prioridades, destinatarios] = await Promise.all([
    listarPrioridades(),
    listarDestinatarios(),
  ]);

  return {
    areas,
    prioridades,
    destinatarios,
    empresas,
    usuarios,
  };
}
