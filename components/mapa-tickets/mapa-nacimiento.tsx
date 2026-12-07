"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Map as MapaLibre, Marker as MarcadorLibre } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { IconoFlechaDerecha, IconoMas } from "@/components/iconos";
import { ESTADO_LABEL } from "@/lib/datos";
import {
  COLOR_ESTADO_MAPA,
  esUbicado,
  type TicketMapa,
  type TicketUbicado,
} from "@/lib/mapa-tickets";

// shortcut: servicio público de OpenFreeMap; migrar a una instancia con SLA si crece el uso.
const ESTILO_CLARO = "https://tiles.openfreemap.org/styles/liberty";
const ESTILO_OSCURO = "https://tiles.openfreemap.org/styles/dark";

// Centro y casco urbano de Nacimiento. Los tickets rurales quedan fuera y se
// muestran como indicadores en el borde del mapa.
const LIMITES_NACIMIENTO: [[number, number], [number, number]] = [
  [-72.699, -37.519],
  [-72.649, -37.485],
];

const MAX_INDICADORES = 4;

interface Borde {
  ticket: TicketUbicado;
  x: number;
  y: number;
  angulo: number;
}

interface Props {
  tickets: TicketMapa[];
  seleccionado: string | null;
  onSeleccionar: (codigo: string) => void;
  onFueraDeVista: (codigos: string[]) => void;
  className?: string;
}

function estiloActual() {
  return document.documentElement.classList.contains("dark")
    ? ESTILO_OSCURO
    : ESTILO_CLARO;
}

function limitar(valor: number, minimo: number, maximo: number) {
  return Math.min(maximo, Math.max(minimo, valor));
}

function crearMarcador(ticket: TicketUbicado) {
  const envoltorio = document.createElement("div");
  envoltorio.className = "group";

  const boton = document.createElement("button");
  boton.type = "button";
  boton.title = `${ticket.codigo} · ${ticket.sector}`;
  boton.setAttribute(
    "aria-label",
    `${ticket.codigo}, ${ticket.sector}, ${ESTADO_LABEL[ticket.estado]}`,
  );
  boton.className =
    "relative flex h-6 w-6 items-center justify-center rounded-full border-2 border-white text-[9px] font-bold text-white shadow-[0_2px_6px_rgb(0_0_0/0.35)] transition-transform duration-150 group-hover:scale-125 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-verde-600 dark:text-[#121811]";
  boton.style.backgroundColor = COLOR_ESTADO_MAPA[ticket.estado];
  boton.style.cursor = "pointer";
  boton.textContent = ticket.codigo.slice(-2);

  const etiqueta = document.createElement("span");
  etiqueta.className =
    "pointer-events-none absolute bottom-full left-1/2 z-20 mb-2 hidden -translate-x-1/2 whitespace-nowrap rounded-md border border-ink-200/80 bg-surface px-2 py-1 text-[11px] font-semibold leading-none text-ink-800 shadow-panel group-hover:block";
  etiqueta.textContent = `${ticket.codigo} · ${ticket.sector}`;

  envoltorio.appendChild(boton);
  envoltorio.appendChild(etiqueta);

  return { envoltorio, boton, etiqueta };
}

export function MapaNacimiento({
  tickets,
  seleccionado,
  onSeleccionar,
  onFueraDeVista,
  className = "",
}: Props) {
  const contenedorRef = useRef<HTMLDivElement>(null);
  const mapaRef = useRef<MapaLibre | null>(null);
  const marcadoresRef = useRef<MarcadorLibre[]>([]);
  const ticketsRef = useRef(tickets);
  const alSeleccionarRef = useRef(onSeleccionar);
  const alCambiarBordesRef = useRef(onFueraDeVista);
  const [maplibre, setMaplibre] = useState<typeof import("maplibre-gl") | null>(
    null,
  );
  const [listo, setListo] = useState(false);
  const [error, setError] = useState(false);
  const [bordes, setBordes] = useState<Borde[]>([]);

  useEffect(() => {
    ticketsRef.current = tickets;
  }, [tickets]);

  useEffect(() => {
    alSeleccionarRef.current = onSeleccionar;
    alCambiarBordesRef.current = onFueraDeVista;
  }, [onSeleccionar, onFueraDeVista]);

  const actualizarBordes = useCallback(() => {
    const mapa = mapaRef.current;
    const contenedor = contenedorRef.current;
    if (!mapa || !contenedor) return;

    const ancho = contenedor.clientWidth;
    const alto = contenedor.clientHeight;
    const centroX = ancho / 2;
    const centroY = alto / 2;

    // Zona visible del mapa fuera de los paneles flotantes: el encabezado
    // ocupa la franja superior y el detalle la derecha en escritorio.
    const esEscritorio = window.matchMedia("(min-width: 1024px)").matches;
    const margenIzquierda = 20;
    const margenDerecha = esEscritorio ? 400 : 20;
    const margenArriba = esEscritorio ? 116 : 200;
    const margenAbajo = esEscritorio ? 100 : 64;
    const limiteDerecha = ancho - margenDerecha;
    const limiteAbajo = alto - margenAbajo;

    const posicionados = ticketsRef.current.filter(esUbicado).map((ticket) => {
      const punto = mapa.project([ticket.longitud, ticket.latitud]);
      return { ticket, x: punto.x, y: punto.y };
    });

    const fuera = posicionados.filter(
      (punto) =>
        punto.x < margenIzquierda ||
        punto.x > limiteDerecha ||
        punto.y < margenArriba ||
        punto.y > limiteAbajo,
    );

    alCambiarBordesRef.current(fuera.map((punto) => punto.ticket.codigo));

    const indicadores = fuera
      .map((punto) => {
        const dx = punto.x - centroX;
        const dy = punto.y - centroY;
        return {
          ticket: punto.ticket,
          x: limitar(punto.x, margenIzquierda + 48, limiteDerecha - 48),
          y: limitar(punto.y, margenArriba + 14, limiteAbajo - 14),
          angulo: (Math.atan2(dy, dx) * 180) / Math.PI,
          distancia: dx * dx + dy * dy,
        };
      })
      .sort((a, b) => a.distancia - b.distancia)
      .slice(0, MAX_INDICADORES);

    setBordes(
      indicadores.map(({ ticket, x, y, angulo }) => ({
        ticket,
        x,
        y,
        angulo,
      })),
    );
  }, []);

  useEffect(() => {
    let activo = true;
    let mapa: MapaLibre | null = null;

    void import("maplibre-gl")
      .then((modulo) => {
        if (!activo || !contenedorRef.current) return;

        modulo.setWorkerUrl(
          new URL(
            "maplibre-gl/dist/maplibre-gl-worker.mjs",
            import.meta.url,
          ).toString(),
        );

        mapa = new modulo.Map({
          container: contenedorRef.current,
          style: estiloActual(),
          bounds: LIMITES_NACIMIENTO,
          fitBoundsOptions: { padding: 28 },
          minZoom: 9,
          maxZoom: 18,
          attributionControl: false,
          dragRotate: false,
          pitchWithRotate: false,
          touchZoomRotate: true,
        });

        mapa.on("load", () => {
          if (!activo) return;
          setListo(true);
          mapa?.resize();
          // El contenedor cambia de tamaño entre la creación y el primer
          // render; se vuelve a encuadrar Nacimiento con el tamaño final.
          mapa?.fitBounds(LIMITES_NACIMIENTO, { padding: 28, duration: 0 });
          actualizarBordes();
        });
        mapa.on("moveend", actualizarBordes);
        mapa.on("resize", actualizarBordes);
        mapa.on("click", () => {
          // Clic en el mapa (no en un pin): vuelve a la vista general.
          alSeleccionarRef.current("");
          mapa?.fitBounds(LIMITES_NACIMIENTO, { padding: 28 });
        });

        mapaRef.current = mapa;
        setMaplibre(modulo);
      })
      .catch(() => {
        if (activo) setError(true);
      });

    return () => {
      activo = false;
      marcadoresRef.current.forEach((marcador) => marcador.remove());
      marcadoresRef.current = [];
      mapa?.remove();
      mapaRef.current = null;
    };
  }, [actualizarBordes]);

  useEffect(() => {
    const mapa = mapaRef.current;
    if (!mapa || !maplibre || !listo) return;

    marcadoresRef.current.forEach((marcador) => marcador.remove());
    marcadoresRef.current = [];

    const totalesPorPunto = new Map<string, number>();
    for (const ticket of tickets) {
      if (!esUbicado(ticket)) continue;
      const clave = `${ticket.latitud},${ticket.longitud}`;
      totalesPorPunto.set(clave, (totalesPorPunto.get(clave) ?? 0) + 1);
    }
    const indicePorPunto = new Map<string, number>();

    for (const ticket of tickets) {
      if (!esUbicado(ticket)) continue;
      const clave = `${ticket.latitud},${ticket.longitud}`;
      const total = totalesPorPunto.get(clave) ?? 1;
      const indice = indicePorPunto.get(clave) ?? 0;
      indicePorPunto.set(clave, indice + 1);

      // Los tickets que comparten coordenada exacta se abren en abanico para
      // que todos sean visibles (los datos de ejemplo apuntan al mismo punto).
      let desplazamiento: [number, number] | undefined;
      if (total > 1) {
        const radio = Math.max(22, (total * 30) / (2 * Math.PI));
        const angulo = -Math.PI / 2 + (indice / total) * Math.PI * 2;
        desplazamiento = [
          Math.cos(angulo) * radio,
          Math.sin(angulo) * radio,
        ];
      }

      const { envoltorio, boton, etiqueta } = crearMarcador(ticket);
      if (ticket.codigo === seleccionado) {
        boton.classList.add(
          "ring-2",
          "ring-verde-600",
          "ring-offset-2",
          "scale-125",
        );
        envoltorio.style.zIndex = "10";
        etiqueta.style.display = "block";
      }
      boton.addEventListener("click", (evento) => {
        evento.stopPropagation();
        alSeleccionarRef.current(ticket.codigo);
      });
      const marcador = new maplibre.Marker({
        element: envoltorio,
        anchor: "center",
        ...(desplazamiento ? { offset: desplazamiento } : {}),
      })
        .setLngLat([ticket.longitud, ticket.latitud])
        .addTo(mapa);
      marcadoresRef.current.push(marcador);
    }

    actualizarBordes();
  }, [tickets, maplibre, listo, seleccionado, actualizarBordes]);

  useEffect(() => {
    const observador = new MutationObserver(() => {
      mapaRef.current?.setStyle(estiloActual());
    });
    observador.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });
    return () => observador.disconnect();
  }, []);

  useEffect(() => {
    const mapa = mapaRef.current;
    const ticket = tickets.find(
      (item) => item.codigo === seleccionado && esUbicado(item),
    );
    if (!mapa || !ticket || !esUbicado(ticket)) return;

    const esMovil = window.matchMedia("(max-width: 1023px)").matches;
    mapa.flyTo({
      center: [ticket.longitud, ticket.latitud],
      zoom: Math.max(mapa.getZoom(), 15),
      padding: esMovil ? { top: 0, right: 0, bottom: 320, left: 0 } : undefined,
      duration: 900,
    });
  }, [seleccionado, tickets, listo]);

  return (
    <div className={`overflow-hidden ${className}`}>
      <div
        ref={contenedorRef}
        role="region"
        aria-label="Mapa de tickets de Nacimiento"
        className="h-full w-full"
      />

      {bordes.map(({ ticket, x, y, angulo }) => (
        <button
          key={ticket.codigo}
          type="button"
          onClick={() => onSeleccionar(ticket.codigo)}
          title={`${ticket.codigo} · ${ticket.direccion} (fuera de la vista)`}
          aria-label={`Ir a ${ticket.codigo}, fuera de la vista`}
          className="absolute z-20 flex -translate-x-1/2 -translate-y-1/2 items-center gap-1 whitespace-nowrap rounded-full border border-ink-200/70 bg-surface/95 py-1 pl-1.5 pr-2 text-[10px] font-bold text-ink-700 shadow-panel backdrop-blur transition hover:border-ink-300 hover:text-ink-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-verde-600"
          style={{ left: x, top: y }}
        >
          <span
            className="h-2.5 w-2.5 rounded-full"
            style={{ background: COLOR_ESTADO_MAPA[ticket.estado] }}
          />
          {ticket.codigo}
          <span style={{ transform: `rotate(${angulo}deg)` }}>
            <IconoFlechaDerecha className="h-3 w-3 text-ink-400" />
          </span>
        </button>
      ))}

      <div className="absolute bottom-3 right-3 z-20 flex flex-col overflow-hidden rounded-lg border border-ink-200/70 bg-surface/95 shadow-panel backdrop-blur">
        <button
          type="button"
          onClick={() => mapaRef.current?.zoomIn()}
          aria-label="Acercar mapa"
          className="flex h-8 w-8 items-center justify-center text-ink-600 transition hover:bg-ink-100 hover:text-ink-900"
        >
          <IconoMas className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => mapaRef.current?.zoomOut()}
          aria-label="Alejar mapa"
          className="flex h-8 w-8 items-center justify-center border-t border-ink-200/60 text-base font-semibold text-ink-600 transition hover:bg-ink-100 hover:text-ink-900"
        >
          −
        </button>
        <button
          type="button"
          onClick={() => {
            onSeleccionar("");
            mapaRef.current?.fitBounds(LIMITES_NACIMIENTO, { padding: 28 });
          }}
          aria-label="Volver a la vista general"
          title="Volver a la vista general"
          className="flex h-8 w-8 items-center justify-center border-t border-ink-200/60 text-ink-500 transition hover:bg-ink-100 hover:text-ink-900"
        >
          <svg
            viewBox="0 0 24 24"
            className="h-3.5 w-3.5"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
          >
            <circle cx="12" cy="12" r="7" />
            <circle cx="12" cy="12" r="1.6" fill="currentColor" />
            <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
          </svg>
        </button>
      </div>

      {!listo && !error ? (
        <div className="pointer-events-none absolute inset-0 z-10 grid place-items-center">
          <span className="rounded-full border border-ink-200/70 bg-surface/90 px-3 py-1.5 text-xs font-medium text-ink-500 shadow-panel backdrop-blur">
            Cargando mapa…
          </span>
        </div>
      ) : null}

      {error ? (
        <div className="absolute inset-0 z-40 grid place-items-center bg-paper/95 p-6 text-center">
          <div>
            <p className="text-sm font-semibold text-ink-900">
              No se pudo cargar el mapa
            </p>
            <p className="mt-1 text-sm text-ink-500">
              Revisa la conexión o consulta los tickets desde el listado.
            </p>
          </div>
        </div>
      ) : null}
    </div>
  );
}
