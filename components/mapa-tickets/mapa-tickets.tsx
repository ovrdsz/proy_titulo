"use client";

import { useCallback, useMemo, useState } from "react";
import { EtiquetaEstado } from "@/components/badges/etiqueta-estado";
import { EtiquetaPrioridad } from "@/components/badges/etiqueta-prioridad";
import {
  IconoBuscar,
  IconoCerrar,
  IconoFlechaDerecha,
  IconoTicket,
  IconoUbicacion,
} from "@/components/iconos";
import { BotonEnlace } from "@/components/ui/boton-enlace";
import { CampoTexto } from "@/components/ui/campo";
import { Selector } from "@/components/ui/selector";
import { ESTADO_LABEL, ESTADOS } from "@/lib/datos";
import {
  COLOR_ESTADO_MAPA,
  contarEstadosMapa,
  esUbicado,
  filtrarTicketsMapa,
  LEYENDA_MAPA,
  ticketsSinUbicacion,
  type TicketMapa,
} from "@/lib/mapa-tickets";
import { MapaNacimiento } from "./mapa-nacimiento";

function textoDias(ticket: TicketMapa) {
  if (ticket.diasRestantes === null) return "Cerrado";
  if (ticket.diasRestantes < 0) return `Vencido ${Math.abs(ticket.diasRestantes)} d.`;
  if (ticket.diasRestantes === 0) return "Vence hoy";
  return `Vence en ${ticket.diasRestantes} d.`;
}

function claseDias(ticket: TicketMapa) {
  if (ticket.diasRestantes === null) return "text-ink-400";
  if (ticket.diasRestantes < 0) return "text-red-700";
  if (ticket.diasRestantes <= 2) return "text-amarillo";
  return "text-ink-500";
}

function Buscador({
  valor,
  onChange,
}: {
  valor: string;
  onChange: (valor: string) => void;
}) {
  return (
    <div className="relative">
      <IconoBuscar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
      <CampoTexto
        value={valor}
        onChange={(evento) => onChange(evento.target.value)}
        placeholder="Buscar ticket"
        aria-label="Buscar ticket"
        className="pl-9"
      />
    </div>
  );
}

function SelectorEstado({
  valor,
  onChange,
}: {
  valor: string;
  onChange: (valor: string) => void;
}) {
  return (
    <Selector
      aria-label="Filtrar por estado"
      value={valor}
      onChange={(evento) => onChange(evento.target.value)}
    >
      <option value="">Todos los estados</option>
      {ESTADOS.map((estado) => (
        <option key={estado} value={estado}>
          {ESTADO_LABEL[estado]}
        </option>
      ))}
    </Selector>
  );
}

function Leyenda({ tickets }: { tickets: TicketMapa[] }) {
  const conteos = useMemo(() => contarEstadosMapa(tickets), [tickets]);

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
      {LEYENDA_MAPA.map(({ estado, color }) => (
        <span
          key={estado}
          className="inline-flex items-center gap-1.5 text-[11px] text-ink-500"
        >
          <span className="h-2 w-2 rounded-full" style={{ background: color }} />
          {ESTADO_LABEL[estado]}
          <span className="font-semibold tabular-nums text-ink-700">
            {conteos[estado]}
          </span>
        </span>
      ))}
    </div>
  );
}

function FilaResumen({
  ticket,
  onSeleccionar,
}: {
  ticket: TicketMapa;
  onSeleccionar: (codigo: string) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onSeleccionar(ticket.codigo)}
      className="flex w-full items-center gap-2 rounded-md px-1.5 py-1 text-left transition hover:bg-ink-100/70"
    >
      <span
        className="h-2 w-2 shrink-0 rounded-full"
        style={{ background: COLOR_ESTADO_MAPA[ticket.estado] }}
      />
      <span className="shrink-0 font-mono text-[11px] font-bold text-verde-700">
        {ticket.codigo}
      </span>
      <span className="min-w-0 flex-1 truncate text-[11px] text-ink-500">
        {ticket.direccion}
      </span>
      <IconoFlechaDerecha className="h-3 w-3 shrink-0 text-ink-400" />
    </button>
  );
}

function ResumenPanel({
  tickets,
  totalFiltrados,
  fuera,
  sinUbicacion,
  onSeleccionar,
}: {
  tickets: TicketMapa[];
  totalFiltrados: number;
  fuera: TicketMapa[];
  sinUbicacion: TicketMapa[];
  onSeleccionar: (codigo: string) => void;
}) {
  const conteos = useMemo(() => contarEstadosMapa(tickets), [tickets]);
  const maximo = Math.max(1, ...LEYENDA_MAPA.map(({ estado }) => conteos[estado]));

  return (
    <div className="pointer-events-auto max-h-full overflow-y-auto rounded-2xl border border-white/40 bg-surface/90 p-4 shadow-panel backdrop-blur-md">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-ink-400">
            Panel rápido
          </p>
          <h2 className="mt-0.5 text-lg font-bold text-ink-900">
            Pulso del territorio
          </h2>
        </div>
        <span className="rounded-full bg-verde-600 px-2 py-1 text-[11px] font-bold text-white">
          {tickets.length}
        </span>
      </div>

      {tickets.length === 0 ? (
        <p className="mt-4 text-sm text-ink-500">
          No hay tickets registrados todavía.
        </p>
      ) : (
        <>
          <div className="mt-4 space-y-2">
            {LEYENDA_MAPA.map(({ estado, color }) => {
              const total = conteos[estado];
              return (
                <div key={estado} className="flex items-center gap-2">
                  <span
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{ background: color }}
                  />
                  <span className="w-[8.75rem] shrink-0 text-[10px] leading-tight text-ink-500">
                    {ESTADO_LABEL[estado]}
                  </span>
                  <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-ink-100">
                    <span
                      className="block h-full rounded-full"
                      style={{
                        width: `${(total / maximo) * 100}%`,
                        background: color,
                      }}
                    />
                  </span>
                  <span className="w-5 text-right text-[11px] font-bold tabular-nums text-ink-700">
                    {total}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="mt-4 border-t border-ink-100 pt-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-ink-400">
                Fuera de la vista
              </p>
              <span className="text-[10px] tabular-nums text-ink-400">
                {fuera.length}
              </span>
            </div>
            <div className="mt-2 space-y-1">
              {fuera.slice(0, 3).map((ticket) => (
                <FilaResumen
                  key={ticket.codigo}
                  ticket={ticket}
                  onSeleccionar={onSeleccionar}
                />
              ))}
              {fuera.length === 0 ? (
                <p className="text-[11px] text-ink-400">
                  Todos los tickets ubicados caben en la vista actual.
                </p>
              ) : fuera.length > 3 ? (
                <p className="px-1.5 text-[10px] text-ink-400">
                  y {fuera.length - 3} más
                </p>
              ) : null}
            </div>
          </div>

          <div className="mt-3 border-t border-ink-100 pt-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-ink-400">
                Sin ubicación
              </p>
              <span className="text-[10px] tabular-nums text-ink-400">
                {sinUbicacion.length}
              </span>
            </div>
            <div className="mt-2 space-y-1">
              {sinUbicacion.slice(0, 3).map((ticket) => (
                <FilaResumen
                  key={ticket.codigo}
                  ticket={ticket}
                  onSeleccionar={onSeleccionar}
                />
              ))}
              {sinUbicacion.length === 0 ? (
                <p className="text-[11px] text-ink-400">
                  Todos los tickets tienen coordenadas registradas.
                </p>
              ) : sinUbicacion.length > 3 ? (
                <p className="px-1.5 text-[10px] text-ink-400">
                  y {sinUbicacion.length - 3} más
                </p>
              ) : null}
            </div>
          </div>

          <p className="mt-3 flex items-center gap-1.5 text-[11px] text-ink-400">
            <IconoUbicacion className="h-3 w-3" />
            {totalFiltrados} tickets con los filtros actuales.
          </p>
        </>
      )}
    </div>
  );
}

function DetalleTicket({
  ticket,
  onCerrar,
  className = "",
}: {
  ticket: TicketMapa;
  onCerrar: () => void;
  className?: string;
}) {
  const ubicado = esUbicado(ticket);
  return (
    <div
      className={`pointer-events-auto max-h-full overflow-y-auto rounded-2xl border border-white/40 bg-surface/95 p-4 shadow-panel backdrop-blur-md pagina-entrada ${className}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <span className="rounded bg-ink-100 px-1.5 py-0.5 font-mono text-xs font-bold text-verde-700">
            {ticket.codigo}
          </span>
          <h2 className="mt-2 text-lg font-bold leading-snug text-ink-900">
            {ticket.empresa}
          </h2>
          <p className="text-xs text-ink-500">{ticket.area}</p>
        </div>
        <button
          type="button"
          onClick={onCerrar}
          aria-label="Cerrar detalle"
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-ink-400 transition hover:bg-ink-100 hover:text-ink-700"
        >
          <IconoCerrar className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <EtiquetaEstado estado={ticket.estado} />
        <span className={`text-xs font-medium tabular-nums ${claseDias(ticket)}`}>
          {textoDias(ticket)}
        </span>
      </div>

      <div className="mt-4 flex items-start gap-2.5 rounded-lg bg-ink-50 p-3">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-surface text-verde-700 shadow-tarjeta">
          <IconoUbicacion className="h-4 w-4" />
        </span>
        <div className="min-w-0">
          <p className="text-xs font-semibold text-ink-800">{ticket.direccion}</p>
          <p className="text-[11px] text-ink-400">
            {ubicado ? `${ticket.sector} · Nacimiento` : "Sin coordenadas registradas"}
          </p>
        </div>
      </div>

      <dl className="mt-3 grid grid-cols-2 gap-2 text-xs">
        <div className="rounded-lg border border-ink-100 p-2">
          <dt className="text-[10px] font-semibold uppercase tracking-wide text-ink-400">
            Prioridad
          </dt>
          <dd className="mt-1">
            <EtiquetaPrioridad prioridad={ticket.prioridad} />
          </dd>
        </div>
        <div className="rounded-lg border border-ink-100 p-2">
          <dt className="text-[10px] font-semibold uppercase tracking-wide text-ink-400">
            Sector
          </dt>
          <dd className="mt-0.5 truncate font-medium text-ink-800">
            {ticket.sector}
          </dd>
        </div>
      </dl>

      <BotonEnlace
        href={`/tickets/${encodeURIComponent(ticket.codigo)}`}
        size="sm"
        className="mt-4 w-full"
      >
        Abrir ticket
      </BotonEnlace>
    </div>
  );
}

export function MapaTicketsCliente({ tickets }: { tickets: TicketMapa[] }) {
  const [estado, setEstado] = useState("");
  const [busqueda, setBusqueda] = useState("");
  const [seleccionado, setSeleccionado] = useState<string | null>(null);
  const [fueraVista, setFueraVista] = useState<string[]>([]);
  const [hojaAbierta, setHojaAbierta] = useState(false);

  const filtrados = useMemo(
    () => filtrarTicketsMapa(tickets, { estado, busqueda }),
    [tickets, estado, busqueda],
  );
  const ubicados = useMemo(
    () => filtrados.filter(esUbicado),
    [filtrados],
  );
  const sinUbicacion = useMemo(
    () => ticketsSinUbicacion(filtrados),
    [filtrados],
  );
  const fuera = useMemo(
    () =>
      fueraVista
        .map((codigo) => filtrados.find((ticket) => ticket.codigo === codigo))
        .filter((ticket): ticket is TicketMapa => Boolean(ticket)),
    [fueraVista, filtrados],
  );
  const detalle = useMemo(
    () => filtrados.find((ticket) => ticket.codigo === seleccionado) ?? null,
    [filtrados, seleccionado],
  );

  const seleccionar = useCallback((codigo: string) => {
    setSeleccionado(codigo || null);
    setHojaAbierta(false);
  }, []);

  const cambiarBordes = useCallback((codigos: string[]) => {
    setFueraVista(codigos);
  }, []);

  const pendientes = fuera.length + sinUbicacion.length;

  return (
    <div className="-mx-4 -my-4 h-[calc(100dvh-3.5rem)] overflow-hidden sm:-mx-6 sm:-my-6 lg:-mx-8">
      <div className="relative h-full overflow-hidden">
        <MapaNacimiento
          tickets={filtrados}
          seleccionado={seleccionado}
          onSeleccionar={seleccionar}
          onFueraDeVista={cambiarBordes}
          className="absolute inset-0"
        />

        <div className="pointer-events-none absolute inset-x-0 top-0 z-10 h-32 bg-gradient-to-b from-black/25 to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-24 bg-gradient-to-t from-black/20 to-transparent" />

        <header className="absolute inset-x-3 top-3 z-30 flex flex-col gap-2 sm:inset-x-4 sm:top-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="rounded-2xl border border-white/40 bg-surface/85 px-3.5 py-2.5 shadow-panel backdrop-blur-md sm:px-4 sm:py-3">
            <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-verde-700 sm:text-[10px]">
              Nacimiento · Territorio
            </p>
            <h1 className="mt-0.5 text-xl font-bold tracking-tight text-ink-900 sm:text-2xl">
              Mapa de tickets
            </h1>
            <p className="mt-0.5 text-[11px] text-ink-500 sm:mt-1 sm:text-xs">
              {ubicados.length} en el mapa · {sinUbicacion.length} sin ubicación
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="min-w-0 flex-1 sm:w-52 sm:flex-none">
              <Buscador valor={busqueda} onChange={setBusqueda} />
            </div>
            <div className="w-44 shrink-0">
              <SelectorEstado valor={estado} onChange={setEstado} />
            </div>
          </div>
        </header>

        <div className="absolute bottom-3 left-3 z-30 hidden rounded-xl border border-white/40 bg-surface/85 px-3 py-2.5 shadow-panel backdrop-blur-md lg:block">
          <p className="mb-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-ink-400">
            Estado de los tickets
          </p>
          <Leyenda tickets={tickets} />
          <p className="mt-2 text-[9px] text-ink-400">
            <a
              href="https://openfreemap.org"
              target="_blank"
              rel="noreferrer"
              className="underline hover:text-ink-600"
            >
              OpenFreeMap
            </a>{" "}
            ·{" "}
            <a
              href="https://www.openmaptiles.org/"
              target="_blank"
              rel="noreferrer"
              className="underline hover:text-ink-600"
            >
              © OpenMapTiles
            </a>{" "}
            ·{" "}
            <a
              href="https://www.openstreetmap.org/copyright"
              target="_blank"
              rel="noreferrer"
              className="underline hover:text-ink-600"
            >
              © OpenStreetMap
            </a>
          </p>
        </div>

        <p className="absolute bottom-1 left-3 z-10 rounded bg-surface/80 px-1.5 py-0.5 text-[8px] text-ink-500 backdrop-blur lg:hidden">
          <a
            href="https://openfreemap.org"
            target="_blank"
            rel="noreferrer"
            className="underline"
          >
            OpenFreeMap
          </a>{" "}
          ·{" "}
          <a
            href="https://www.openmaptiles.org/"
            target="_blank"
            rel="noreferrer"
            className="underline"
          >
            © OpenMapTiles
          </a>{" "}
          ·{" "}
          <a
            href="https://www.openstreetmap.org/copyright"
            target="_blank"
            rel="noreferrer"
            className="underline"
          >
            © OpenStreetMap
          </a>
        </p>

        <aside className="pointer-events-none absolute bottom-4 right-4 top-28 z-30 hidden w-[350px] flex-col gap-3 lg:flex">
          {detalle ? (
            <DetalleTicket
              ticket={detalle}
              onCerrar={() => seleccionar("")}
            />
          ) : (
            <ResumenPanel
              tickets={tickets}
              totalFiltrados={filtrados.length}
              fuera={fuera}
              sinUbicacion={sinUbicacion}
              onSeleccionar={seleccionar}
            />
          )}
        </aside>

        {detalle ? (
          <DetalleTicket
            ticket={detalle}
            onCerrar={() => seleccionar("")}
            className="absolute inset-x-3 bottom-12 z-30 max-h-[70dvh] overflow-y-auto lg:hidden"
          />
        ) : pendientes > 0 ? (
          <button
            type="button"
            onClick={() => setHojaAbierta(true)}
            className="absolute bottom-4 left-3 z-30 flex items-center gap-1.5 rounded-full border border-white/50 bg-surface/90 px-3 py-1.5 text-xs font-semibold text-ink-700 shadow-panel backdrop-blur-md lg:hidden"
          >
            <IconoTicket className="h-3.5 w-3.5 text-verde-700" />
            Tickets
            <span className="rounded-full bg-ink-100 px-1.5 py-0.5 text-[10px] font-bold tabular-nums text-ink-600">
              {pendientes}
            </span>
          </button>
        ) : null}

        {hojaAbierta ? (
          <div
            className="absolute inset-0 z-40 flex items-end bg-black/30 lg:hidden"
            onClick={() => setHojaAbierta(false)}
          >
            <div
              className="max-h-[78dvh] w-full overflow-y-auto rounded-t-2xl border-t border-ink-200 bg-surface p-4 shadow-panel"
              onClick={(evento) => evento.stopPropagation()}
            >
              <div className="mb-3 flex items-center justify-between gap-2">
                <p className="text-sm font-bold text-ink-900">
                  Tickets fuera del mapa
                </p>
                <button
                  type="button"
                  onClick={() => setHojaAbierta(false)}
                  aria-label="Cerrar panel"
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-500 transition hover:bg-ink-100 hover:text-ink-700"
                >
                  <IconoCerrar className="h-4 w-4" />
                </button>
              </div>
              <ResumenPanel
                tickets={tickets}
                totalFiltrados={filtrados.length}
                fuera={fuera}
                sinUbicacion={sinUbicacion}
                onSeleccionar={seleccionar}
              />
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
