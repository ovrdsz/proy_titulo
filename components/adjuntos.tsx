"use client";

import { useRef, useState, type ChangeEvent } from "react";

import { IconoArchivoTexto, IconoCerrar } from "@/components/iconos";
import {
  ACCEPT_ADJUNTOS,
  MAX_ADJUNTOS,
  agregarAdjuntos,
  formatearTamano,
  procesarAdjuntos,
  quitarAdjunto,
  type AdjuntoSeleccionado,
} from "@/lib/adjuntos";
import type { AdjuntoTicket } from "@/lib/datos/tipos";
import type { ErroresArchivos } from "@/lib/errores-envio";

export type { AdjuntoSeleccionado };

const SIN_ERRORES: ErroresArchivos = { porId: {} };

export function useAdjuntos() {
  const [adjuntos, setAdjuntos] = useState<AdjuntoSeleccionado[]>([]);
  const [aviso, setAviso] = useState<string | null>(null);
  const [errores, setErrores] = useState<ErroresArchivos>(SIN_ERRORES);
  const contador = useRef(0);

  function agregar(evento: ChangeEvent<HTMLInputElement>) {
    const lista = evento.target.files;
    if (!lista || lista.length === 0) return;

    const archivos = Array.from(lista);
    evento.target.value = "";

    const disponibles = Math.max(0, MAX_ADJUNTOS - adjuntos.length);
    const resultado = procesarAdjuntos(archivos, disponibles);

    if (resultado.validos.length > 0) {
      const nuevos = resultado.validos.map((archivo) => ({
        id: `adjunto-${++contador.current}`,
        nombre: archivo.name,
        tamano: archivo.size,
        archivo,
      }));
      setAdjuntos((previos) => agregarAdjuntos(previos, nuevos));
      setErrores(SIN_ERRORES);
    }

    setAviso(resultado.errores.length > 0 ? resultado.errores.join(" ") : null);
  }

  function quitar(id: string) {
    setAdjuntos((previos) => quitarAdjunto(previos, id));
    setErrores(SIN_ERRORES);
  }

  function limpiar() {
    setAdjuntos([]);
    setAviso(null);
    setErrores(SIN_ERRORES);
  }

  function reemplazar(nuevos: AdjuntoSeleccionado[]) {
    setAdjuntos(nuevos);
    setAviso(null);
    setErrores(SIN_ERRORES);
  }

  function marcarRemotos(ids: Record<string, number>) {
    setAdjuntos((previos) => {
      let cambio = false;
      const siguientes = previos.map((adjunto) => {
        const remoteId = ids[adjunto.id];
        if (!remoteId || adjunto.remoteId === remoteId) return adjunto;
        cambio = true;
        return { ...adjunto, remoteId };
      });
      return cambio ? siguientes : previos;
    });
  }

  return {
    adjuntos,
    aviso,
    errores,
    marcarErrores: setErrores,
    agregar,
    quitar,
    limpiar,
    reemplazar,
    marcarRemotos,
  };
}

export function BotonAdjuntarAntecedentes({
  onAgregar,
}: {
  onAgregar: (evento: ChangeEvent<HTMLInputElement>) => void;
}) {
  return (
    <label className="inline-flex h-8 w-fit cursor-pointer items-center gap-1.5 rounded-lg border border-ink-200 bg-surface px-2.5 text-xs text-ink-600 transition-colors hover:bg-ink-50">
      <IconoArchivoTexto className="h-4 w-4" />
      Antecedentes
      <input
        type="file"
        accept={ACCEPT_ADJUNTOS}
        multiple
        aria-label="Adjuntar antecedentes"
        className="sr-only"
        onChange={onAgregar}
      />
    </label>
  );
}

export function ListaAdjuntosSeleccionados({
  adjuntos,
  onQuitar,
  errores,
}: {
  adjuntos: AdjuntoSeleccionado[];
  onQuitar: (id: string) => void;
  errores?: ErroresArchivos;
}) {
  const mensajes = [
    ...Object.values(errores?.porId ?? {}),
    ...(errores?.general ? [errores.general] : []),
  ];
  if (adjuntos.length === 0 && mensajes.length === 0) return null;

  return (
    <>
      {adjuntos.length > 0 ? (
        <ul className="mt-2 space-y-1">
          {adjuntos.map((adjunto) => {
            const error = errores?.porId[adjunto.id];
            return (
              <li
                key={adjunto.id}
                className={`flex items-center gap-2 rounded-lg border px-2.5 py-1.5 ${
                  error ? "border-red-500" : "border-ink-200/70"
                }`}
              >
                <IconoArchivoTexto className="h-4 w-4 shrink-0 text-ink-400" />
                <span className="min-w-0 flex-1 truncate text-[12px] text-ink-700">
                  {adjunto.nombre}
                </span>
                <span className="shrink-0 text-[11px] tabular-nums text-ink-400">
                  {formatearTamano(adjunto.tamano)}
                </span>
                <button
                  type="button"
                  aria-label={`Quitar ${adjunto.nombre}`}
                  onClick={() => onQuitar(adjunto.id)}
                  className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-ink-500 transition-colors hover:text-red-600"
                >
                  <IconoCerrar className="h-3 w-3" />
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
      {mensajes.length > 0 ? (
        <ul className="mt-2 space-y-1">
          {mensajes.map((mensaje) => (
            <li
              key={mensaje}
              className="text-[11px] font-medium text-red-600"
            >
              {mensaje}
            </li>
          ))}
        </ul>
      ) : null}
    </>
  );
}

export function ListaAdjuntos({ adjuntos }: { adjuntos: AdjuntoTicket[] }) {
  if (adjuntos.length === 0) return null;

  return (
    <ul className="space-y-1">
      {adjuntos.map((adjunto) => (
        <li key={adjunto.id}>
          <a
            href={adjunto.url}
            download
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-2 rounded-lg border border-ink-200/70 px-2.5 py-1.5 text-[12px] text-ink-700 transition-colors hover:border-verde-300 hover:text-verde-700"
          >
            <IconoArchivoTexto className="h-4 w-4 shrink-0 text-ink-400" />
            <span className="min-w-0 flex-1 truncate">{adjunto.nombre}</span>
            <span className="shrink-0 text-[11px] tabular-nums text-ink-400">
              {formatearTamano(adjunto.tamano)}
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}
