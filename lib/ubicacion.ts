export interface Ubicacion {
  latitud: number;
  longitud: number;
  precision: number;
}

export interface Punto {
  latitud: number;
  longitud: number;
}

const OPCIONES: PositionOptions = {
  enableHighAccuracy: true,
  timeout: 10000,
  maximumAge: 30000,
};

export function mensajeErrorUbicacion(codigo: number): string {
  if (codigo === 1) {
    return "No autorizaste el uso de tu ubicación. Puedes completarla manualmente.";
  }
  if (codigo === 3) {
    return "El GPS tardó demasiado en responder. Puedes completar la ubicación manualmente.";
  }
  return "No se pudo obtener la ubicación. Revisa que el GPS esté activo o complétala manualmente.";
}

export function obtenerUbicacion(): Promise<Ubicacion> {
  return new Promise((resolver, rechazar) => {
    if (!navigator.geolocation) {
      rechazar(new Error(mensajeErrorUbicacion(2)));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (posicion) =>
        resolver({
          latitud: posicion.coords.latitude,
          longitud: posicion.coords.longitude,
          precision: posicion.coords.accuracy,
        }),
      (error) => rechazar(new Error(mensajeErrorUbicacion(error.code))),
      OPCIONES,
    );
  });
}

export function formatearCoordenadas(latitud: number, longitud: number): string {
  return `${latitud.toFixed(6)}, ${longitud.toFixed(6)}`;
}

export function parsearCoordenadas(valor?: string): Punto | null {
  if (!valor) return null;

  const [latTexto = "", lonTexto = ""] = valor.split(",");
  if (!latTexto.trim() || !lonTexto.trim()) return null;

  const latitud = Number(latTexto);
  const longitud = Number(lonTexto);
  if (!Number.isFinite(latitud) || !Number.isFinite(longitud)) return null;
  if (Math.abs(latitud) > 90 || Math.abs(longitud) > 180) return null;

  // El backend guarda 7 decimales; más precisión hace que rechace el valor.
  return {
    latitud: Number(latitud.toFixed(7)),
    longitud: Number(longitud.toFixed(7)),
  };
}
