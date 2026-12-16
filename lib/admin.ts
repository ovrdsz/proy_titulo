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

export interface DestinatarioAdmin {
  id: number;
  nombre: string;
  correo: string;
  area: AreaAdmin | null;
  empresa: { rut: string; nombre: string } | null;
  activo: boolean;
}

export interface EmpresaAdmin {
  rut: string;
  nombre: string;
  activo: boolean;
  direccion_comercial: string | null;
  direccion_base: string | null;
  contacto_administrador_nombre: string | null;
  contacto_administrador_correo: string | null;
  contacto_administrador_telefono: string | null;
  contacto_supervisor_nombre: string | null;
  contacto_supervisor_correo: string | null;
  contacto_supervisor_telefono: string | null;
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
  areas: AreaAdmin[];
  is_active: boolean;
  puede_reabrir: boolean;
  puede_modificar_contratos?: boolean;
  invitacion_pendiente?: boolean;
}

export interface DatosAdmin {
  areas: AreaAdmin[];
  prioridades: PrioridadAdmin[];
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
