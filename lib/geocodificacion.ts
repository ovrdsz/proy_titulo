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
  "locality",
  "suburb",
  "neighbourhood",
  "city_district",
  "quarter",
  "borough",
] as const;

interface PropiedadesPhoton {
  osm_type?: string;
  osm_id?: number | string;
  name?: string;
  street?: string;
  housenumber?: string;
  locality?: string;
  suburb?: string;
  neighbourhood?: string;
  city_district?: string;
  quarter?: string;
  borough?: string;
  city?: string;
  state?: string;
  country?: string;
  [clave: string]: string | number | undefined;
}

export interface ResultadoPhoton {
  properties?: PropiedadesPhoton;
  geometry?: {
    type?: string;
    coordinates?: unknown;
  };
}

export interface RespuestaPhoton {
  features?: ResultadoPhoton[];
}

function armarDireccion(propiedades: PropiedadesPhoton): string {
  const partes = [propiedades.street, propiedades.housenumber].filter(
    (parte): parte is string => Boolean(parte?.trim()),
  );
  return partes.join(" ") || propiedades.name?.trim() || "";
}

function armarSector(propiedades: PropiedadesPhoton): string {
  for (const campo of CAMPOS_SECTOR) {
    const valor = propiedades[campo];
    if (typeof valor === "string" && valor.trim()) return valor;
  }
  return "";
}

function armarEtiqueta(
  propiedades: PropiedadesPhoton,
  direccion: string,
): string {
  const vistas = new Set<string>();

  return [
    propiedades.name,
    direccion,
    propiedades.city,
    propiedades.state,
    propiedades.country,
  ]
    .map((parte) => parte?.trim())
    .filter((parte): parte is string => Boolean(parte))
    .filter((parte) => {
      if (vistas.has(parte)) return false;
      vistas.add(parte);
      return true;
    })
    .join(", ");
}

function coordenadasDe(
  resultado: ResultadoPhoton,
): { latitud: number; longitud: number } | null {
  const coordenadas = resultado.geometry?.coordinates;
  if (!Array.isArray(coordenadas) || coordenadas.length < 2) return null;

  const [longitud, latitud] = coordenadas;
  if (
    typeof latitud !== "number" ||
    typeof longitud !== "number" ||
    !Number.isFinite(latitud) ||
    !Number.isFinite(longitud) ||
    Math.abs(latitud) > 90 ||
    Math.abs(longitud) > 180
  ) {
    return null;
  }

  return { latitud, longitud };
}

export function mapearResultadoPhoton(
  cuerpo: RespuestaPhoton,
): DireccionSugerida | null {
  const resultado = cuerpo.features?.[0];
  if (!resultado) return null;

  const propiedades = resultado.properties ?? {};
  const direccion = armarDireccion(propiedades);
  const sector = armarSector(propiedades);

  if (!direccion && !sector) return null;
  return { direccion, sector };
}

export function mapearResultadosBusqueda(
  cuerpo: RespuestaPhoton,
): SugerenciaBusqueda[] {
  if (!Array.isArray(cuerpo.features)) return [];

  return cuerpo.features.flatMap((resultado) => {
    const punto = coordenadasDe(resultado);
    if (!punto) return [];

    const propiedades = resultado.properties ?? {};
    const direccion = armarDireccion(propiedades);
    if (!direccion) return [];

    const sector = armarSector(propiedades);
    return [
      {
        id: `${propiedades.osm_type ?? ""}${propiedades.osm_id ?? `${punto.latitud},${punto.longitud}`}`,
        direccion,
        sector,
        etiqueta: armarEtiqueta(propiedades, direccion) || direccion,
        latitud: punto.latitud,
        longitud: punto.longitud,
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
