"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState, type TouchEvent } from "react";

import {
  IconoCerrar,
  IconoFlechaDerecha,
  IconoFlechaIzquierda,
} from "@/components/iconos";
import { Dialogo } from "@/components/ui/dialogo";
import type { FotoTicket } from "@/lib/tickets";

const UMBRAL_DESLIZAMIENTO = 50;

function Miniatura({
  foto,
  onAbrir,
}: {
  foto: FotoTicket;
  onAbrir: () => void;
}) {
  const [noDisponible, setNoDisponible] = useState(false);

  if (noDisponible) {
    return (
      <div className="flex h-20 items-center justify-center rounded-lg border border-dashed border-ink-200 bg-ink-50 px-3 text-center text-xs text-ink-400">
        Archivo no disponible
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={onAbrir}
      aria-label={`Ampliar ${foto.nombre}`}
      className="group relative overflow-hidden rounded-lg border border-ink-200/70 transition-colors hover:border-verde-300 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-verde-600 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
    >
      <Image
        src={foto.url}
        alt={foto.nombre}
        width={320}
        height={160}
        unoptimized
        loading="lazy"
        decoding="async"
        onError={() => setNoDisponible(true)}
        className="h-20 w-full object-cover transition-transform duration-300 group-hover:scale-105"
      />
    </button>
  );
}

export function GaleriaFotos({ fotos }: { fotos: FotoTicket[] }) {
  const [activa, setActiva] = useState<number | null>(null);
  const inicioX = useRef<number | null>(null);
  const deslizamientoReciente = useRef(false);

  const cerrar = () => setActiva(null);

  const mover = useCallback(
    (delta: number) =>
      setActiva((indice) =>
        indice === null
          ? indice
          : (indice + delta + fotos.length) % fotos.length,
      ),
    [fotos.length],
  );

  useEffect(() => {
    if (activa === null) return;

    const alPulsar = (evento: KeyboardEvent) => {
      if (evento.key === "ArrowRight") mover(1);
      else if (evento.key === "ArrowLeft") mover(-1);
    };

    window.addEventListener("keydown", alPulsar);
    return () => window.removeEventListener("keydown", alPulsar);
  }, [activa, mover]);

  useEffect(() => {
    if (activa === null) return;

    const anterior = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = anterior;
    };
  }, [activa]);

  const alTocarInicio = (evento: TouchEvent) => {
    inicioX.current = evento.touches[0]?.clientX ?? null;
    deslizamientoReciente.current = false;
  };

  const alTocarFin = (evento: TouchEvent) => {
    if (inicioX.current === null) return;

    const delta =
      (evento.changedTouches[0]?.clientX ?? inicioX.current) - inicioX.current;
    inicioX.current = null;

    if (Math.abs(delta) < UMBRAL_DESLIZAMIENTO) return;
    // El navegador puede emitir un click después del deslizamiento: no debe
    // interpretarse como un toque en el fondo y cerrar el visor.
    deslizamientoReciente.current = true;
    mover(delta < 0 ? 1 : -1);
  };

  const fotoActiva = activa === null ? null : fotos[activa];

  return (
    <>
      <div className="grid grid-cols-2 gap-2">
        {fotos.map((foto, indice) => (
          <Miniatura
            key={foto.id}
            foto={foto}
            onAbrir={() => setActiva(indice)}
          />
        ))}
      </div>

      {fotoActiva ? (
        <Dialogo
          etiqueta="Visor de fotografías"
          onCerrar={cerrar}
          className="flex-col bg-black/80 backdrop-blur-sm"
        >
          <div className="flex items-center justify-between px-4 py-3">
            <span className="text-sm font-medium tabular-nums text-white/90">
              {`${(activa ?? 0) + 1} / ${fotos.length}`}
            </span>
            <button
              type="button"
              aria-label="Cerrar visor"
              onClick={cerrar}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
            >
              <IconoCerrar className="h-5 w-5" />
            </button>
          </div>

          <div
            data-testid="area-visor"
            onTouchStart={alTocarInicio}
            onTouchEnd={alTocarFin}
            onClick={(evento) => {
              if (
                evento.target === evento.currentTarget &&
                !deslizamientoReciente.current
              ) {
                cerrar();
              }
            }}
            className="relative flex flex-1 select-none items-center justify-center overflow-hidden px-12 sm:px-16"
          >
            <Image
              src={fotoActiva.url}
              alt={fotoActiva.nombre}
              width={1200}
              height={900}
              unoptimized
              loading="lazy"
              decoding="async"
              draggable={false}
              className="h-auto w-auto max-h-full max-w-full rounded-lg object-contain shadow-2xl"
            />

            {fotos.length > 1 ? (
              <>
                <button
                  type="button"
                  aria-label="Fotografía anterior"
                  onClick={() => mover(-1)}
                  className="absolute left-3 hidden h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50 sm:flex"
                >
                  <IconoFlechaIzquierda className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  aria-label="Fotografía siguiente"
                  onClick={() => mover(1)}
                  className="absolute right-3 hidden h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50 sm:flex"
                >
                  <IconoFlechaDerecha className="h-5 w-5" />
                </button>
              </>
            ) : null}
          </div>

          <p className="px-4 pb-5 pt-3 text-center text-sm text-white/80">
            {fotoActiva.nombre}
          </p>
        </Dialogo>
      ) : null}
    </>
  );
}
