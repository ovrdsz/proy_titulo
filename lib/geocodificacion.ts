export interface DireccionSugerida {
  direccion: string;
  sector: string;
}

const CAMPOS_SECTOR = [
  "suburb",
  "neighbourhood",
  "city_district",
  "quarter",
  "borough",
  "town",
  "village",
  "hamlet",
  "municipality",
  "city",
] as const;

interface DireccionNominatim {
  road?: string;
  house_number?: string;
  [clave: string]: string | undefined;
}

interface ResultadoNominatim {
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
