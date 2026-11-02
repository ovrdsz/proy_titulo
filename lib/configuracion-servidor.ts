import "server-only";

import { llamarBackend } from "./backend-servidor";

export interface ConfiguracionSistema {
  permitir_modificar_fecha: boolean;
}

const POR_DEFECTO: ConfiguracionSistema = { permitir_modificar_fecha: false };

export async function obtenerConfiguracion(): Promise<ConfiguracionSistema> {
  try {
    const respuesta = await llamarBackend("/api/configuracion/");
    if (!respuesta.ok) return POR_DEFECTO;

    const datos = (await respuesta.json()) as {
      permitir_modificar_fecha?: unknown;
    };

    return {
      permitir_modificar_fecha: datos.permitir_modificar_fecha === true,
    };
  } catch {
    return POR_DEFECTO;
  }
}
