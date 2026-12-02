import "server-only";

import {
  mapearResultadoNominatim,
  mapearResultadosBusqueda,
  type SugerenciaBusqueda,
} from "@/lib/geocodificacion";

const NOMINATIM_URL =
  process.env.NOMINATIM_URL ?? "https://nominatim.openstreetmap.org/reverse";

const NOMINATIM_BUSQUEDA_URL =
  process.env.NOMINATIM_SEARCH_URL ??
  "https://nominatim.openstreetmap.org/search";

const USER_AGENT =
  "proyecto-muni-fiscalizacion/0.1 (proxy geocodificación)";

const MAX_CACHE = 500;
const CACHE = new Map<string, { direccion: string; sector: string } | null>();
const CACHE_BUSQUEDA = new Map<string, SugerenciaBusqueda[]>();

let ultimaSalida = 0;
const MINIMO_ENTRE_CONSULTAS_MS = 1100;

async function esperarEspacio(): Promise<void> {
  const ahora = Date.now();
  const espera = MINIMO_ENTRE_CONSULTAS_MS - (ahora - ultimaSalida);
  if (espera > 0) {
    await new Promise((resolver) => setTimeout(resolver, espera));
  }
  ultimaSalida = Date.now();
}

function limpiarCache(): void {
  if (CACHE.size > MAX_CACHE) CACHE.clear();
  if (CACHE_BUSQUEDA.size > MAX_CACHE) CACHE_BUSQUEDA.clear();
}

function parsearCoordenada(valor: string | null): number | null {
  if (valor === null || valor.trim() === "") return null;
  const numero = Number(valor);
  if (!Number.isFinite(numero)) return null;
  return numero;
}

async function buscarEnNominatim(consulta: string): Promise<Response> {
  const termino = consulta.trim().slice(0, 200);
  if (termino.length < 3) return Response.json([]);

  if (CACHE_BUSQUEDA.has(termino)) {
    return Response.json(CACHE_BUSQUEDA.get(termino) ?? []);
  }

  const url = new URL(NOMINATIM_BUSQUEDA_URL);
  url.searchParams.set("q", termino);
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("addressdetails", "1");
  url.searchParams.set("limit", "5");
  url.searchParams.set("countrycodes", "cl");
  url.searchParams.set("accept-language", "es");
  url.searchParams.set("email", "fiscalizacion@muni.cl");

  let respuesta: Response;
  try {
    await esperarEspacio();
    respuesta = await fetch(url, {
      headers: {
        "User-Agent": USER_AGENT,
        "Accept-Language": "es",
      },
      signal: AbortSignal.timeout(10000),
      cache: "no-store",
    });
  } catch {
    return Response.json({ error: "nominatim-no-disponible" }, { status: 502 });
  }

  if (!respuesta.ok) {
    return Response.json({ error: "nominatim-error" }, { status: 502 });
  }

  let cuerpo: unknown;
  try {
    cuerpo = await respuesta.json();
  } catch {
    return Response.json({ error: "nominatim-error" }, { status: 502 });
  }

  const resultados = mapearResultadosBusqueda(
    Array.isArray(cuerpo)
      ? (cuerpo as Parameters<typeof mapearResultadosBusqueda>[0])
      : [],
  );
  CACHE_BUSQUEDA.set(termino, resultados);
  limpiarCache();
  return Response.json(resultados);
}

export async function GET(request: Request): Promise<Response> {
  const params = new URL(request.url).searchParams;
  if (params.has("q")) {
    return buscarEnNominatim(params.get("q") ?? "");
  }

  const latitud = parsearCoordenada(params.get("lat"));
  const longitud = parsearCoordenada(params.get("lon"));

  const latInvalida =
    latitud === null || latitud < -90 || latitud > 90;
  const lonInvalida =
    longitud === null || longitud < -180 || longitud > 180;
  if (latInvalida || lonInvalida) {
    return Response.json({ error: "coordenadas-invalidas" }, { status: 400 });
  }

  const clave = `${latitud.toFixed(5)},${longitud.toFixed(5)}`;
  if (CACHE.has(clave)) {
    return Response.json(CACHE.get(clave) ?? null);
  }

  const url = new URL(NOMINATIM_URL);
  url.searchParams.set("lat", params.get("lat")!.trim());
  url.searchParams.set("lon", params.get("lon")!.trim());
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("zoom", "18");
  url.searchParams.set("addressdetails", "1");
  url.searchParams.set("layer", "address");
  url.searchParams.set("accept-language", "es");
  url.searchParams.set("email", "fiscalizacion@muni.cl");

  let respuesta: Response;
  try {
    await esperarEspacio();
    respuesta = await fetch(url, {
      headers: {
        "User-Agent": USER_AGENT,
        "Accept-Language": "es",
      },
      signal: AbortSignal.timeout(10000),
      cache: "no-store",
    });
  } catch {
    return Response.json({ error: "nominatim-no-disponible" }, { status: 502 });
  }

  if (!respuesta.ok) {
    return Response.json({ error: "nominatim-error" }, { status: 502 });
  }

  let cuerpo: unknown;
  try {
    cuerpo = await respuesta.json();
  } catch {
    return Response.json({ error: "nominatim-error" }, { status: 502 });
  }

  if (!cuerpo || typeof cuerpo !== "object" || "error" in cuerpo) {
    CACHE.set(clave, null);
    limpiarCache();
    return Response.json(null);
  }

  const direccion = mapearResultadoNominatim(
    cuerpo as Parameters<typeof mapearResultadoNominatim>[0],
  );
  CACHE.set(clave, direccion);
  limpiarCache();
  return Response.json(direccion);
}
