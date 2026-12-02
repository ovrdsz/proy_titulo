export interface DireccionSugerida {
  direccion: string;
  sector: string;
}

export interface SugerenciaBusqueda extends DireccionSugerida {
  id: string;
  etiqueta: string;
  latitud: number;
  longitud: number;
}

const CAMPOS_SECTOR = [
  "suburb",
  "neighbourhood",
  "city_district",
  "quarter",
  "borough",
] as const;

interface DireccionNominatim {
  road?: string;
  house_number?: string;
  [clave: string]: string | undefined;
}

interface ResultadoNominatim {
  address?: DireccionNominatim;
}

interface ResultadoBusquedaNominatim {
  place_id?: number | string;
  lat?: string;
  lon?: string;
  display_name?: string;
  name?: string;
  address?: DireccionNominatim;
}

function armarDireccion(address: DireccionNominatim): string {
  const partes = [address.road, address.house_number].filter(
    (parte): parte is string => Boolean(parte?.trim()),
  );
  return partes.join(" ");
}

function armarSector(address: DireccionNominatim): string {
  for (const campo of CAMPOS_SECTOR) {
    const valor = address[campo];
    if (valor?.trim()) return valor;
  }
  return "";
}

export function mapearResultadoNominatim(
  cuerpo: ResultadoNominatim,
): DireccionSugerida | null {
  const address = cuerpo.address;
  if (!address) return null;

  const direccion = armarDireccion(address);
  const sector = armarSector(address);

  if (!direccion && !sector) return null;
  return { direccion, sector };
}

function primeraParte(valor?: string): string {
  return valor?.split(",")[0]?.trim() ?? "";
}

export function mapearResultadosBusqueda(
  cuerpo: ResultadoBusquedaNominatim[],
): SugerenciaBusqueda[] {
  if (!Array.isArray(cuerpo)) return [];

  return cuerpo.flatMap((resultado) => {
    const latitud = Number(resultado.lat);
    const longitud = Number(resultado.lon);
    if (
      !Number.isFinite(latitud) ||
      !Number.isFinite(longitud) ||
      Math.abs(latitud) > 90 ||
      Math.abs(longitud) > 180
    ) {
      return [];
    }

    const address = resultado.address ?? {};
    const direccion =
      armarDireccion(address) ||
      resultado.name?.trim() ||
      primeraParte(resultado.display_name);
    if (!direccion) return [];

    const sector = armarSector(address);
    return [
      {
        id: String(resultado.place_id ?? `${latitud},${longitud}`),
        direccion,
        sector,
        etiqueta: resultado.display_name?.trim() || direccion,
        latitud,
        longitud,
      },
    ];
  });
}

export async function geocodificarInversa(
  latitud: number,
  longitud: number,
): Promise<DireccionSugerida | null> {
  let respuesta: Response;
  try {
    respuesta = await fetch(
      `/api/geocodificacion?lat=${latitud}&lon=${longitud}`,
      { cache: "no-store" },
    );
  } catch {
    return null;
  }

  if (!respuesta.ok) return null;

  try {
    const cuerpo = (await respuesta.json()) as DireccionSugerida | null;
    if (!cuerpo || (!cuerpo.direccion && !cuerpo.sector)) return null;
    return cuerpo;
  } catch {
    return null;
  }
}

export async function buscarDirecciones(
  consulta: string,
): Promise<SugerenciaBusqueda[]> {
  const termino = consulta.trim();
  if (termino.length < 3) return [];

  let respuesta: Response;
  try {
    respuesta = await fetch(
      `/api/geocodificacion?q=${encodeURIComponent(termino)}`,
      { cache: "no-store" },
    );
  } catch {
    return [];
  }

  if (!respuesta.ok) return [];

  try {
    const cuerpo = (await respuesta.json()) as SugerenciaBusqueda[];
    return Array.isArray(cuerpo) ? cuerpo : [];
  } catch {
    return [];
  }
}
