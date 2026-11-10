export interface AreaAdmin {
  id: number;
  nombre: string;
  activa: boolean;
}

export interface PrioridadAdmin {
  id: number;
  codigo: string;
  nombre: string;
  dias_habiles: number;
  activa: boolean;
}

export interface FeriadoAdmin {
  id: number;
  fecha: string;
  nombre: string;
  activo: boolean;
  irrenunciable: boolean;
}

export interface DestinatarioAdmin {
  id: number;
  nombre: string;
  correo: string;
  activo: boolean;
}

export interface EmpresaAdmin {
  rut: string;
  nombre: string;
  activo: boolean;
}

export interface UsuarioAdmin {
  id: number;
  nombre: string;
  correo: string;
  rut: string | null;
  rol: "MUNICIPAL" | "EMPRESA";
  cargo: string;
  empresa: EmpresaAdmin | null;
  area_id: number | null;
  area: AreaAdmin | null;
  is_active: boolean;
}

export interface DatosAdmin {
  areas: AreaAdmin[];
  prioridades: PrioridadAdmin[];
  feriados: FeriadoAdmin[];
  destinatarios: DestinatarioAdmin[];
  empresas: EmpresaAdmin[];
  usuarios: UsuarioAdmin[];
}

export const CARGOS_MUNICIPALES = [
  { valor: "ADMINISTRADOR", label: "Administrador" },
  { valor: "DIRECTOR", label: "Director" },
  { valor: "INSPECTOR", label: "Usuario municipal" },
];

export const ROLES_USUARIO = [
  { valor: "MUNICIPAL", label: "Municipal" },
  { valor: "EMPRESA", label: "Empresa" },
];
