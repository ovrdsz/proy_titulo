"use client";

import Script from "next/script";
import { useEffect, useRef, useState } from "react";
import {
  formatearCoordenadas,
  parsearCoordenadas,
  type Punto,
} from "@/lib/ubicacion";
import { IconoCamara, IconoUbicacion } from "./iconos";

interface Props {
  coords?: string;
  onCoordsChange?: (coords: string) => void;
}

function posicionDe(punto: Punto): google.maps.LatLngLiteral {
  return { lat: punto.latitud, lng: punto.longitud };
}

export function MapaReferencial({ coords, onCoordsChange }: Props) {
  const clave = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
  const punto = parsearCoordenadas(coords);
  const contenedorRef = useRef<HTMLDivElement>(null);
  const mapaRef = useRef<google.maps.Map | null>(null);
  const marcadorRef = useRef<google.maps.Marker | null>(null);
  const alCambiarRef = useRef(onCoordsChange);
  const coordsRef = useRef(coords);
  const [errorCarga, setErrorCarga] = useState(false);

  useEffect(() => {
    alCambiarRef.current = onCoordsChange;
    coordsRef.current = coords;
  }, [onCoordsChange, coords]);

  function inicializarMapa() {
    const inicial = parsearCoordenadas(coordsRef.current);
    if (!contenedorRef.current || !inicial) return;

    const mapa = new google.maps.Map(contenedorRef.current, {
      center: posicionDe(inicial),
      zoom: 17,
      mapTypeControl: false,
      streetViewControl: false,
      fullscreenControl: false,
    });

    // shortcut: google.maps.Marker está deprecado; migrar a AdvancedMarkerElement
    // cuando se configure un Map ID de producción.
    const marcador = new google.maps.Marker({
      map: mapa,
      position: posicionDe(inicial),
      title: "Ubicación del ticket",
      draggable: Boolean(alCambiarRef.current),
    });

    marcador.addListener("dragend", () => {
      const posicion = marcador.getPosition();
      if (!posicion) return;
      alCambiarRef.current?.(
        formatearCoordenadas(posicion.lat(), posicion.lng()),
      );
    });

    mapaRef.current = mapa;
    marcadorRef.current = marcador;
  }

  useEffect(() => {
    const mapa = mapaRef.current;
    const marcador = marcadorRef.current;
    const siguiente = parsearCoordenadas(coords);
    if (!mapa || !marcador || !siguiente) return;

    const actual = marcador.getPosition();
    if (
      actual &&
      Math.abs(actual.lat() - siguiente.latitud) < 1e-6 &&
      Math.abs(actual.lng() - siguiente.longitud) < 1e-6
    ) {
      return;
    }

    const posicion = posicionDe(siguiente);
    marcador.setPosition(posicion);
    mapa.panTo(posicion);
  }, [coords]);

  if (clave && punto && !errorCarga) {
    return (
      <div className="relative overflow-hidden rounded-lg border border-ink-200/70">
        <div
          ref={contenedorRef}
          role="region"
          aria-label="Mapa de la ubicación del ticket"
          data-testid="mapa-google"
          className="h-44 w-full"
        />
        <Script
          src={`https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(clave)}&v=weekly&libraries=marker&language=es`}
          strategy="afterInteractive"
          onReady={inicializarMapa}
          onError={() => setErrorCarga(true)}
        />
      </div>
    );
  }

  if (!coords) {
    return (
      <div className="flex h-44 w-full flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed border-ink-200 bg-ink-50/40 px-4 text-center">
        <IconoUbicacion className="h-4 w-4 text-ink-400" />
        <p className="text-sm font-medium text-ink-500">
          Sin coordenadas registradas
        </p>
      </div>
    );
  }
  return (
    <div className="relative overflow-hidden rounded-lg border border-ink-200/70">
      <svg viewBox="0 0 400 200" className="h-44 w-full">
        <rect width="400" height="200" fill="var(--color-ink-100)" />
        <g fill="var(--color-ink-200)">
          <rect x="0" y="0" width="150" height="70" rx="4" />
          <rect x="0" y="90" width="150" height="110" rx="4" />
          <rect x="170" y="0" width="230" height="70" rx="4" />
          <rect x="170" y="90" width="230" height="110" rx="4" />
        </g>
        <g stroke="var(--color-paper)" strokeWidth="10">
          <line x1="0" y1="80" x2="400" y2="80" />
          <line x1="160" y1="0" x2="160" y2="200" />
        </g>
        <g stroke="var(--color-ink-300)" strokeWidth="1.5" strokeDasharray="5 5">
          <line x1="160" y1="85" x2="160" y2="195" />
        </g>
        <rect
          x="178"
          y="98"
          width="60"
          height="40"
          rx="4"
          fill="var(--color-verde-100)"
        />
        <path
          d="M0 150 Q 60 140 120 155 T 250 150"
          stroke="var(--color-azul-100)"
          strokeWidth="12"
          fill="none"
          opacity="0.8"
        />
        <g transform="translate(285 110)">
          <circle r="14" fill="var(--color-verde-500)" opacity="0.15" />
          <circle
            r="7"
            fill="var(--color-verde-600)"
            stroke="var(--color-surface)"
            strokeWidth="2"
          />
        </g>
      </svg>
      <div className="absolute left-2 top-2 rounded-md bg-surface/90 px-2 py-1 text-xs font-medium tabular-nums text-ink-700 shadow-sm">
        {coords}
      </div>
      <span className="absolute bottom-2 right-2 rounded bg-surface/90 px-1.5 py-0.5 text-xs font-semibold uppercase tracking-wide text-ink-400">
        Vista referencial
      </span>
    </div>
  );
}

export function FotoSimulada({ nombre }: { nombre: string }) {
  return (
    <div className="flex h-20 w-28 flex-col items-center justify-center gap-1 rounded-lg border border-ink-200/70 bg-ink-50 text-ink-400">
      <IconoCamara className="h-4 w-4" />
      <span className="text-xs tabular-nums">{nombre}</span>
    </div>
  );
}
