import "server-only";

import { llamarBackend } from "@/lib/backend-servidor";
import {
  mapearResultadoPhoton,
  mapearResultadosBusqueda,
  type RespuestaPhoton,
  type SugerenciaBusqueda,
} from "@/lib/geocodificacion";

// shortcut: usa el servidor público de Photon; migrar a una instancia propia si crece el uso.
const PHOTON_BUSQUEDA_URL =
  process.env.PHOTON_SEARCH_URL ?? "https://photon.komoot.io/api/";

const PHOTON_REVERSE_URL =
  process.env.PHOTON_REVERSE_URL ?? "https://photon.komoot.io/reverse";

const USER_AGENT =
  "proyecto-muni-fiscalizacion/0.1 (proxy geocodificación)";

const MAX_CACHE = 500;
const CACHE = new Map<string, { direccion: string; sector: string } | null>();
const CACHE_BUSQUEDA = new Map<string, SugerenciaBusqueda[]>();

function limpiarCache(): void {
  if (CACHE.size > MAX_CACHE) CACHE.clear();
  if (CACHE_BUSQUEDA.size > MAX_CACHE) CACHE_BUSQUEDA.clear();
}

const VENTANA_LIMITE_MS = 60_000;
const MAX_CONSULTAS_POR_MINUTO = 120;
const CONSULTAS = new Map<string, { inicio: number; cantidad: number }>();

function permitirConsulta(clave: string): boolean {
  const ahora = Date.now();
  const registro = CONSULTAS.get(clave);
  if (!registro || ahora - registro.inicio >= VENTANA_LIMITE_MS) {
    CONSULTAS.set(clave, { inicio: ahora, cantidad: 1 });
    return true;
  }
  if (registro.cantidad >= MAX_CONSULTAS_POR_MINUTO) return false;
  registro.cantidad += 1;
  return true;
}

function parsearCoordenada(valor: string | null): number | null {
  if (valor === null || valor.trim() === "") return null;
  const numero = Number(valor);
  if (!Number.isFinite(numero)) return null;
  return numero;
}

async function buscarEnPhoton(consulta: string): Promise<Response> {
  const termino = consulta.trim().slice(0, 200);
  if (termino.length < 3) return Response.json([]);

  if (CACHE_BUSQUEDA.has(termino)) {
    return Response.json(CACHE_BUSQUEDA.get(termino) ?? []);
  }

  const url = new URL(PHOTON_BUSQUEDA_URL);
  url.searchParams.set("q", termino);
  url.searchParams.set("limit", "5");
  url.searchParams.set("countrycode", "CL");

  let respuesta: Response;
  try {
    respuesta = await fetch(url, {
      headers: { "User-Agent": USER_AGENT },
      signal: AbortSignal.timeout(10000),
      cache: "no-store",
    });
  } catch {
    return Response.json({ error: "photon-no-disponible" }, { status: 502 });
  }

  if (!respuesta.ok) {
    return Response.json({ error: "photon-error" }, { status: 502 });
  }

  let cuerpo: unknown;
  try {
    cuerpo = await respuesta.json();
  } catch {
    return Response.json({ error: "photon-error" }, { status: 502 });
  }

  const resultados = mapearResultadosBusqueda(
    cuerpo as RespuestaPhoton,
  );
  CACHE_BUSQUEDA.set(termino, resultados);
  limpiarCache();
  return Response.json(resultados);
}

export async function GET(request: Request): Promise<Response> {
  const autenticacion = await llamarBackend("/api/auth/me/");
  if (!autenticacion.ok) {
    const cuerpo = (await autenticacion.json().catch(() => null)) as {
      error?: string;
    } | null;
    return Response.json(
      { error: cuerpo?.error ?? "sesion-expirada" },
      { status: autenticacion.status === 401 ? 401 : 502 },
    );
  }
  const perfil = (await autenticacion.json().catch(() => null)) as {
    id?: number;
  } | null;
  const claveLimite = perfil?.id
    ? `usuario:${perfil.id}`
    : `ip:${request.headers.get("x-forwarded-for") ?? "local"}`;
  if (!permitirConsulta(claveLimite)) {
    return Response.json({ error: "limite-excedido" }, { status: 429 });
  }

  const params = new URL(request.url).searchParams;
  if (params.has("q")) {
    return buscarEnPhoton(params.get("q") ?? "");
  }

  const latitud = parsearCoordenada(params.get("lat"));
  const longitud = parsearCoordenada(params.get("lon"));

  const latInvalida = latitud === null || latitud < -90 || latitud > 90;
  const lonInvalida =
    longitud === null || longitud < -180 || longitud > 180;
  if (latInvalida || lonInvalida) {
    return Response.json({ error: "coordenadas-invalidas" }, { status: 400 });
  }

  const clave = `${latitud.toFixed(5)},${longitud.toFixed(5)}`;
  if (CACHE.has(clave)) {
    return Response.json(CACHE.get(clave) ?? null);
  }

  const url = new URL(PHOTON_REVERSE_URL);
  url.searchParams.set("lat", params.get("lat")!.trim());
  url.searchParams.set("lon", params.get("lon")!.trim());

  let respuesta: Response;
  try {
    respuesta = await fetch(url, {
      headers: { "User-Agent": USER_AGENT },
      signal: AbortSignal.timeout(10000),
      cache: "no-store",
    });
  } catch {
    return Response.json({ error: "photon-no-disponible" }, { status: 502 });
  }

  if (!respuesta.ok) {
    return Response.json({ error: "photon-error" }, { status: 502 });
  }

  let cuerpo: unknown;
  try {
    cuerpo = await respuesta.json();
  } catch {
    return Response.json({ error: "photon-error" }, { status: 502 });
  }

  const direccion = mapearResultadoPhoton(cuerpo as RespuestaPhoton);
  CACHE.set(clave, direccion);
  limpiarCache();
  return Response.json(direccion);
}
