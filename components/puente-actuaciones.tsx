"use client";

import {
  createContext,
  useContext,
  useMemo,
  useRef,
  type ReactNode,
} from "react";

import type { EventoBitacora } from "@/lib/datos";

/* Puente entre el panel de acciones del ticket y su bitácora: ambos son
 * hermanos dentro de la misma página de detalle, así que el evento creado
 * desde el panel se entrega directamente a la bitácora en lugar de esperar
 * al sondeo de fondo. */

export interface OpcionesRegistro {
  /** Desplaza la vista hasta el evento nuevo (por defecto, sí). */
  desplazar?: boolean;
}

type Registrador = (
  evento: EventoBitacora,
  opciones?: OpcionesRegistro,
) => void;

interface Puente {
  suscribir: (registrador: Registrador) => () => void;
  notificar: (evento: EventoBitacora, opciones?: OpcionesRegistro) => void;
}

const Contexto = createContext<Puente | null>(null);

export function ProveedorActuaciones({ children }: { children: ReactNode }) {
  const ref = useRef<Registrador | null>(null);
  const valor = useMemo<Puente>(
    () => ({
      suscribir(registrador) {
        ref.current = registrador;
        return () => {
          if (ref.current === registrador) ref.current = null;
        };
      },
      notificar(evento, opciones) {
        ref.current?.(evento, opciones);
      },
    }),
    [],
  );

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function usePuenteActuaciones(): Puente | null {
  return useContext(Contexto);
}
