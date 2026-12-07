"use client";

import { useEffect, useRef, useState } from "react";
import type { Map as MapaLibre, Marker as MarcadorLibre } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import {
  formatearCoordenadas,
  parsearCoordenadas,
} from "@/lib/ubicacion";
import { IconoCamara, IconoUbicacion } from "./iconos";

// shortcut: usa el servicio público de OpenFreeMap; migrar a una instancia con SLA si crece el uso.
const ESTILO_OPENFREEMAP = "https://tiles.openfreemap.org/styles/liberty";

interface Props {
  coords?: string;
  onCoordsChange?: (coords: string) => void;
}

export function MapaReferencial({ coords, onCoordsChange }: Props) {
  const punto = parsearCoordenadas(coords);
  const hayPunto = Boolean(punto);
  const contenedorRef = useRef<HTMLDivElement>(null);
  const mapaRef = useRef<MapaLibre | null>(null);
  const marcadorRef = useRef<MarcadorLibre | null>(null);
  const alCambiarRef = useRef(onCoordsChange);
  const coordsRef = useRef(coords);
  const [errorCarga, setErrorCarga] = useState(false);

  useEffect(() => {
    alCambiarRef.current = onCoordsChange;
    coordsRef.current = coords;
  }, [onCoordsChange, coords]);

  useEffect(() => {
    if (!hayPunto) return;

    let activo = true;
    let mapa: MapaLibre | null = null;
    let marcador: MarcadorLibre | null = null;

    void import("maplibre-gl")
      .then((maplibre) => {
        if (!activo || !contenedorRef.current) return;

        const inicial = parsearCoordenadas(coordsRef.current);
        if (!inicial) return;

        maplibre.setWorkerUrl(
          new URL(
            "maplibre-gl/dist/maplibre-gl-worker.mjs",
            import.meta.url,
          ).toString(),
        );

        mapa = new maplibre.Map({
          container: contenedorRef.current,
          style: ESTILO_OPENFREEMAP,
          center: [inicial.longitud, inicial.latitud],
          zoom: 17,
          attributionControl: false,
        });

        marcador = new maplibre.Marker({
          draggable: Boolean(alCambiarRef.current),
          color: "#0e7048",
        })
          .setLngLat([inicial.longitud, inicial.latitud])
          .addTo(mapa);

        marcador.on("dragend", () => {
          const posicion = marcador?.getLngLat();
          if (!posicion) return;
          alCambiarRef.current?.(
            formatearCoordenadas(posicion.lat, posicion.lng),
          );
        });

        mapa.on("error", () => {
          if (activo) setErrorCarga(true);
        });

        mapaRef.current = mapa;
        marcadorRef.current = marcador;
      })
      .catch(() => {
        if (activo) setErrorCarga(true);
      });

    return () => {
      activo = false;
      marcador?.remove();
      mapa?.remove();
      mapaRef.current = null;
      marcadorRef.current = null;
    };
  }, [hayPunto]);

  useEffect(() => {
    const mapa = mapaRef.current;
    const marcador = marcadorRef.current;
    const siguiente = parsearCoordenadas(coords);
    if (!mapa || !marcador || !siguiente) return;

    const actual = marcador.getLngLat();
    if (
      Math.abs(actual.lat - siguiente.latitud) < 1e-6 &&
      Math.abs(actual.lng - siguiente.longitud) < 1e-6
    ) {
      return;
    }

    const posicion: [number, number] = [
      siguiente.longitud,
      siguiente.latitud,
    ];
    marcador.setLngLat(posicion);
    mapa.panTo(posicion);
  }, [coords]);

  if (hayPunto && !errorCarga) {
    return (
      <div className="overflow-hidden rounded-lg border border-ink-200/70 bg-surface">
        <div
          ref={contenedorRef}
          role="region"
          aria-label="Mapa de la ubicación del ticket"
          data-testid="mapa-ubicacion"
          className="h-44 w-full"
        />
        <p className="border-t border-ink-100 px-2 py-1 text-xs leading-tight text-ink-500">
          <a
            href="https://openfreemap.org"
            target="_blank"
            rel="noreferrer"
            className="underline hover:text-ink-700"
          >
            OpenFreeMap
          </a>{" "}
          ·{" "}
          <a
            href="https://www.openmaptiles.org/"
            target="_blank"
            rel="noreferrer"
            className="underline hover:text-ink-700"
          >
            © OpenMapTiles
          </a>{" "}
          · Datos de{" "}
          <a
            href="https://www.openstreetmap.org/copyright"
            target="_blank"
            rel="noreferrer"
            className="underline hover:text-ink-700"
          >
            OpenStreetMap
          </a>
        </p>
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
