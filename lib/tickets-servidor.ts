import "server-only";

import { llamarBackend } from "./backend-servidor";
import {
  calcularDiasRestantes,
  construirQueryTickets,
  construirResumen,
  ESTADOS_CERRADOS,
  ESTADOS_TODOS,
  hoyEnSantiago,
  mapearActuacion,
  mapearResumen,
  mapearTicket,
  mesesDelRango,
  mesesDelResumen,
  normalizarPagina,
  type AlcanceReporte,
  type FiltrosTickets,
  type PaginaTickets,
  type PaginaTicketsDTO,
  type ResumenDTO,
  type ResumenIndicadores,
  type ResumenTickets,
  type TicketConFotos,
  type TicketDTO,
} from "./tickets";
import { parsearCoordenadas } from "./ubicacion";
import type { TicketMapa } from "./mapa-tickets";
import type { EventoBitacora, TicketEstado } from "./datos/tipos";

const PAGINA_POR_DEFECTO = 1;
const TAMANO_POR_DEFECTO = 10;
// Límite máximo de `page_size` que acepta el backend (DRF: max_page_size = 200).
const TAMANO_LOTE = 200;
// El reporte detallado trae fotos y bitácora por ticket: 50 fichas por página
// mantienen la respuesta acotada y se recorren todas las páginas.
const TAMANO_REPORTE = 50;

async function obtenerPaginaDTO(
  filtros: FiltrosTickets,
): Promise<PaginaTicketsDTO> {
  const respuesta = await llamarBackend(
    `/api/tickets/${construirQueryTickets(filtros)}`,
  );

  if (!respuesta.ok) {
    throw new Error(`No se pudo listar los tickets (${respuesta.status}).`);
  }

  return (await respuesta.json()) as PaginaTicketsDTO;
}

export async function listarTickets(
  filtros: FiltrosTickets = {},
): Promise<PaginaTickets> {
  const pagina =
    Number(filtros.page ?? PAGINA_POR_DEFECTO) || PAGINA_POR_DEFECTO;
  const tamano =
    Number(filtros.page_size ?? TAMANO_POR_DEFECTO) || TAMANO_POR_DEFECTO;

  const dto = await obtenerPaginaDTO(filtros);
  return normalizarPagina(dto, pagina, tamano);
}

async function contarTickets(filtros: FiltrosTickets): Promise<number> {
  const dto = await obtenerPaginaDTO({ ...filtros, page_size: 1 });
  return dto.count;
}

async function listarTodosLosTickets(
  filtros: FiltrosTickets,
): Promise<TicketDTO[]> {
  const primera = await obtenerPaginaDTO({ ...filtros, page_size: TAMANO_LOTE });
  const dtos = [...primera.results];
  const totalPaginas = Math.ceil(primera.count / TAMANO_LOTE);

  for (let pagina = 2; pagina <= totalPaginas; pagina += 1) {
    const siguiente = await obtenerPaginaDTO({
      ...filtros,
      page: pagina,
      page_size: TAMANO_LOTE,
    });
    if (siguiente.results.length === 0) break;
    dtos.push(...siguiente.results);
  }

  return dtos;
}

/**
 * Todos los tickets visibles para el usuario, reducidos a los datos del mapa.
 * Recorre las páginas internas del listado (200 por página).
 */
export async function listarTicketsMapa(): Promise<TicketMapa[]> {
  const dtos = await listarTodosLosTickets({});
  const hoy = hoyEnSantiago();

  return dtos.map((dto) => {
    const punto = parsearCoordenadas(dto.coordenadas);
    return {
      codigo: dto.codigo,
      empresa: dto.empresa.nombre,
      area: dto.area,
      estado: dto.estado,
      prioridad: dto.prioridad,
      sector: dto.sector ?? "",
      direccion: dto.direccion ?? "",
      diasRestantes: ESTADOS_CERRADOS.includes(dto.estado)
        ? null
        : calcularDiasRestantes(dto.fecha_vencimiento, hoy),
      latitud: punto?.latitud ?? null,
      longitud: punto?.longitud ?? null,
    };
  });
}

export async function obtenerIndicadores(
  filtros: FiltrosTickets = {},
): Promise<ResumenIndicadores> {
  const respuesta = await llamarBackend(
    `/api/tickets/resumen/${construirQueryTickets(filtros)}`,
  );

  if (!respuesta.ok) {
    throw new Error(
      `No se pudo obtener el resumen de tickets (${respuesta.status}).`,
    );
  }

  return mapearResumen((await respuesta.json()) as ResumenDTO);
}

export interface OpcionesResumen {
  /** Usa los meses del rango personalizado en vez de los últimos nueve. */
  mesesDelRango?: boolean;
}

/**
 * Resumen del dashboard: indicadores del backend (conteos y promedios reales),
 * la serie mensual y los próximos vencimientos.
 *
 * El listado de tickets topa en 200 resultados por página, por lo que solo se
 * recorren páginas completas para los tickets abiertos que alimentan
 * "Próximos a vencer". Admite opcionalmente los filtros activos del dashboard.
 */
export async function obtenerResumenTickets(
  hoyOFiltros: Date | FiltrosTickets = hoyEnSantiago(),
  hoyOpcional?: Date,
  opciones: OpcionesResumen = {},
): Promise<ResumenTickets> {
  const esFecha = hoyOFiltros instanceof Date;
  const filtrosBase: FiltrosTickets = esFecha ? {} : hoyOFiltros;
  const hoy: Date = esFecha ? hoyOFiltros : (hoyOpcional ?? hoyEnSantiago());

  const meses = opciones.mesesDelRango
    ? mesesDelRango(filtrosBase.fecha_desde, filtrosBase.fecha_hasta, hoy)
    : mesesDelResumen(hoy);
  const estadosAbiertos = ESTADOS_TODOS.filter(
    (estado) => !ESTADOS_CERRADOS.includes(estado),
  );

  const [indicadores, conteosMeses, abiertos] = await Promise.all([
    obtenerIndicadores(filtrosBase),
    Promise.all(
      meses.map((mes) => {
        if (filtrosBase.fecha_desde && filtrosBase.fecha_desde > mes.hasta) {
          return Promise.resolve(0);
        }
        if (filtrosBase.fecha_hasta && filtrosBase.fecha_hasta < mes.desde) {
          return Promise.resolve(0);
        }
        const desde =
          filtrosBase.fecha_desde && filtrosBase.fecha_desde > mes.desde
            ? filtrosBase.fecha_desde
            : mes.desde;
        const hasta =
          filtrosBase.fecha_hasta && filtrosBase.fecha_hasta < mes.hasta
            ? filtrosBase.fecha_hasta
            : mes.hasta;
        return contarTickets({
          ...filtrosBase,
          fecha_desde: desde,
          fecha_hasta: hasta,
        });
      }),
    ),
    Promise.all(
      estadosAbiertos.map((estado) => {
        if (filtrosBase.estado && filtrosBase.estado !== estado) {
          return Promise.resolve([]);
        }
        return listarTodosLosTickets({ ...filtrosBase, estado });
      }),
    ),
  ]);

  const porMes = Object.fromEntries(
    meses.map((mes, indice) => [mes.clave, conteosMeses[indice]]),
  );

  return construirResumen(indicadores, porMes, abiertos.flat(), hoy, meses);
}

export async function obtenerTicket(
  codigo: string,
): Promise<TicketConFotos | null> {
  const respuesta = await llamarBackend(
    `/api/tickets/${encodeURIComponent(codigo)}/`,
  );

  if (respuesta.status === 404) return null;

  if (!respuesta.ok) {
    throw new Error(`No se pudo obtener el ticket ${codigo} (${respuesta.status}).`);
  }

  return mapearTicket((await respuesta.json()) as TicketDTO);
}

/**
 * Recorre todas las páginas del endpoint de reporte. Con `alcance: "detalle"`
 * cada ticket llega con fotos, antecedentes y bitácora, así que el reporte no
 * necesita una petición por ticket.
 */
async function listarReporteDTOs(
  filtros: FiltrosTickets,
  alcance: AlcanceReporte,
): Promise<TicketDTO[]> {
  const dtos: TicketDTO[] = [];

  for (let pagina = 1; ; pagina += 1) {
    const query = construirQueryTickets({
      ...filtros,
      page: pagina,
      page_size: TAMANO_REPORTE,
    });
    const respuesta = await llamarBackend(
      `/api/tickets/reporte/${query}${query ? "&" : "?"}alcance=${alcance}`,
    );

    if (!respuesta.ok) {
      throw new Error(`No se pudo generar el reporte (${respuesta.status}).`);
    }

    const { results, next } = (await respuesta.json()) as PaginaTicketsDTO;
    if (results.length === 0) break;
    dtos.push(...results);
    if (!next) break;
  }

  return dtos;
}

/**
 * Tickets del reporte PDF. En `alcance: "resumen"` el backend devuelve solo los
 * datos del listado; en `detalle`, la ficha completa de cada ticket.
 */
export async function obtenerTicketsDetallados(
  filtros: FiltrosTickets = {},
  alcance: AlcanceReporte = "detalle",
): Promise<{ dtos: TicketDTO[]; tickets: TicketConFotos[] }> {
  const dtos = await listarReporteDTOs(filtros, alcance);
  return { dtos, tickets: dtos.map((dto) => mapearTicket(dto)) };
}

export interface BitacoraTicket {
  actuaciones: EventoBitacora[];
  estado: TicketEstado;
}

export async function obtenerBitacora(
  codigo: string,
): Promise<BitacoraTicket | null> {
  const respuesta = await llamarBackend(
    `/api/tickets/${encodeURIComponent(codigo)}/`,
  );

  if (respuesta.status === 404) return null;

  if (!respuesta.ok) {
    throw new Error(
      `No se pudo obtener la bitácora de ${codigo} (${respuesta.status}).`,
    );
  }

  const dto = (await respuesta.json()) as TicketDTO;
  return {
    actuaciones: (dto.actuaciones ?? []).map(mapearActuacion),
    estado: dto.estado,
  };
}
