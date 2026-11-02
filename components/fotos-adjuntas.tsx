"use client";

import { useRef, useState, type ChangeEvent } from "react";

import { IconoCerrar, IconoCamara, IconoImagen } from "@/components/iconos";
import type { ErroresArchivos } from "@/lib/errores-envio";
import {
  crearFotoAdjunta,
  liberarFoto,
  mensajeAvisoFotos,
  procesarFotos,
  type FotoAdjunta,
} from "@/lib/fotos-adjuntas";
import { MAX_FOTOS } from "@/lib/nuevo-ticket";

export type { FotoAdjunta };

const SIN_ERRORES_FOTOS: ErroresArchivos = { porId: {} };

export function useFotosAdjuntas() {
  const [fotos, setFotos] = useState<FotoAdjunta[]>([]);
  const [avisoFotos, setAvisoFotos] = useState<string | null>(null);
  const [procesando, setProcesando] = useState(false);
  const [erroresFotos, setErroresFotos] =
    useState<ErroresArchivos>(SIN_ERRORES_FOTOS);
  const contador = useRef(0);

  async function agregar(evento: ChangeEvent<HTMLInputElement>) {
    const lista = evento.target.files;
    if (!lista || lista.length === 0) return;

    const archivos = Array.from(lista);
    evento.target.value = "";

    const disponibles = Math.max(0, MAX_FOTOS - fotos.length);
    setProcesando(true);

    try {
      const resultado = await procesarFotos(archivos, disponibles);

      if (resultado.fotos.length > 0) {
        const nuevas = resultado.fotos.map((archivo) =>
          crearFotoAdjunta(archivo, `foto-${++contador.current}`),
        );
        setFotos((previas) => [...previas, ...nuevas].slice(0, MAX_FOTOS));
        setErroresFotos(SIN_ERRORES_FOTOS);
      }

      setAvisoFotos(mensajeAvisoFotos(resultado));
    } finally {
      setProcesando(false);
    }
  }

  function quitar(id: string) {
    setFotos((previas) => {
      const foto = previas.find((item) => item.id === id);
      if (foto) liberarFoto(foto);
      return previas.filter((item) => item.id !== id);
    });
    setErroresFotos(SIN_ERRORES_FOTOS);
  }

  function limpiar() {
    setFotos((previas) => {
      for (const foto of previas) liberarFoto(foto);
      return [];
    });
    setAvisoFotos(null);
    setErroresFotos(SIN_ERRORES_FOTOS);
  }

  return {
    fotos,
    avisoFotos,
    procesando,
    erroresFotos,
    marcarErroresFotos: setErroresFotos,
    agregar,
    quitar,
    limpiar,
  };
}

export function CuadriculaFotos({
  fotos,
  onQuitar,
  errores,
}: {
  fotos: FotoAdjunta[];
  onQuitar: (id: string) => void;
  errores?: ErroresArchivos;
}) {
  const mensajes = [
    ...Object.values(errores?.porId ?? {}),
    ...(errores?.general ? [errores.general] : []),
  ];
  if (fotos.length === 0 && mensajes.length === 0) return null;

  return (
    <>
      {fotos.length > 0 ? (
        <div className="mt-2 grid grid-cols-4 gap-2">
          {fotos.map((foto) => {
            const error = errores?.porId[foto.id];
            return (
              <div
                key={foto.id}
                className="relative"
                aria-invalid={error ? true : undefined}
              >
                <div
                  role="img"
                  aria-label={foto.nombre}
                  className={`h-16 w-full rounded-lg border bg-ink-100 bg-cover bg-center ${
                    error ? "border-red-500" : "border-ink-200/70"
                  }`}
                  style={{ backgroundImage: `url(${foto.url})` }}
                />
                <button
                  type="button"
                  aria-label={`Quitar ${foto.nombre}`}
                  onClick={() => onQuitar(foto.id)}
                  className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full border border-ink-200 bg-surface text-ink-500 shadow-sm transition-colors hover:text-red-600"
                >
                  <IconoCerrar className="h-3 w-3" />
                </button>
              </div>
            );
          })}
        </div>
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

export function AvisoFotos({ aviso }: { aviso: string | null }) {
  if (!aviso) return null;

  return (
    <p role="status" className="mt-2 text-[11px] font-medium text-amarillo">
      {aviso}
    </p>
  );
}

export function BotonesAdjuntar({
  onAgregar,
}: {
  onAgregar: (evento: ChangeEvent<HTMLInputElement>) => void;
}) {
  return (
    <div className="flex gap-1.5">
      <label className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-ink-200 bg-surface text-ink-500 transition-colors hover:bg-ink-50">
        <IconoCamara className="h-4 w-4" />
        <input
          type="file"
          accept="image/*"
          capture="environment"
          multiple
          aria-label="Adjuntar fotografías"
          className="sr-only"
          onChange={onAgregar}
        />
      </label>
      <label className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-ink-200 bg-surface text-ink-500 transition-colors hover:bg-ink-50">
        <IconoImagen className="h-4 w-4" />
        <input
          type="file"
          accept="image/*"
          multiple
          aria-label="Adjuntar imágenes"
          className="sr-only"
          onChange={onAgregar}
        />
      </label>
    </div>
  );
}
