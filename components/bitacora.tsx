import type { ComponentType } from "react";

import type { EventoBitacora, TipoEvento } from "@/lib/datos";
import {
  IconoAlerta,
  IconoCheckCircular,
  IconoMensaje,
  IconoRepetir,
  IconoTicket,
} from "./iconos";
import { EtiquetaEstado } from "./badges/etiqueta-estado";
import { GaleriaFotos } from "./galeria-fotos";
import { ListaAdjuntos } from "./adjuntos";
import { FotoSimulada } from "./mapa-simulado";

interface NodoDef {
  clase: string;
  Icono: ComponentType<{ className?: string }>;
}

const NODOS: Record<TipoEvento, NodoDef> = {
  CREACION: {
    clase: "border-azul-100 bg-azul-50 text-azul",
    Icono: IconoTicket,
  },
  RESPUESTA: {
    clase: "border-amarillo-100 bg-amarillo-50 text-amarillo",
    Icono: IconoMensaje,
  },
  COMENTARIO: {
    clase: "border-ink-200 bg-ink-50 text-ink-500",
    Icono: IconoMensaje,
  },
  SOLICITUD_SUBSANACION: {
    clase: "border-rojo-100 bg-rojo-50 text-rojo",
    Icono: IconoRepetir,
  },
  CONFORMIDAD: {
    clase: "border-verde-100 bg-verde-50 text-verde",
    Icono: IconoCheckCircular,
  },
  CIERRE: {
    clase: "border-verde-100 bg-verde-50 text-verde",
    Icono: IconoCheckCircular,
  },
  REAPERTURA: {
    clase: "border-azul-100 bg-azul-50 text-azul",
    Icono: IconoRepetir,
  },
  VENCIMIENTO: {
    clase: "border-rojo-100 bg-rojo-50 text-rojo",
    Icono: IconoAlerta,
  },
};

function NodoTipo({ tipo }: { tipo: TipoEvento }) {
  const { clase, Icono } = NODOS[tipo] ?? NODOS.COMENTARIO;
  return (
    <span
      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border ${clase}`}
    >
      <Icono className="h-4 w-4" />
    </span>
  );
}

function TarjetaEvento({
  evento,
  esUltimo,
  animada = false,
  resaltada = false,
}: {
  evento: EventoBitacora;
  esUltimo: boolean;
  animada?: boolean;
  resaltada?: boolean;
}) {
  return (
    <div
      data-evento-id={evento.id}
      className={`flex gap-4 ${animada ? "evento-entrada" : ""} ${
        resaltada ? "evento-destacado" : ""
      }`}
    >
      <div className="flex flex-col items-center">
        <NodoTipo tipo={evento.tipo} />
        {esUltimo ? null : (
          <div className="mt-2 w-px flex-1 bg-ink-200/70" />
        )}
      </div>
      <div className="min-w-0 flex-1 pb-7">
        <div className="tarjeta-evento rounded-xl border border-ink-200/70 bg-surface p-4 shadow-tarjeta">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[13px] font-semibold text-ink-900">
              {evento.autor}
              <span className="ml-2 font-normal text-ink-400">{evento.rol}</span>
            </p>
            <p className="text-[11px] tabular-nums text-ink-400">
              {evento.hora} · {evento.fecha}
            </p>
          </div>
          {evento.estadoDesde && evento.estadoHasta ? (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <EtiquetaEstado estado={evento.estadoDesde} />
              <span className="text-ink-300">→</span>
              <EtiquetaEstado estado={evento.estadoHasta} />
            </div>
          ) : null}
          {evento.texto ? (
            <p className="mt-2 text-[13px] leading-relaxed text-ink-700 wrap-break-word">
              {evento.texto}
            </p>
          ) : null}
          {evento.galeria?.length ? (
            <div className="mt-3">
              <GaleriaFotos fotos={evento.galeria} />
            </div>
          ) : evento.fotos?.length ? (
            <div className="mt-3 flex flex-wrap gap-2">
              {evento.fotos.map((f) => (
                <FotoSimulada key={f} nombre={f} />
              ))}
            </div>
          ) : null}
          {evento.adjuntos?.length ? (
            <div className="mt-3">
              <ListaAdjuntos adjuntos={evento.adjuntos} />
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export function Bitacora({
  eventos,
  nuevos,
  destacados,
}: {
  eventos: EventoBitacora[];
  nuevos?: ReadonlySet<number>;
  destacados?: ReadonlySet<number>;
}) {
  return (
    <div>
      {eventos.map((e, indice) => (
        <TarjetaEvento
          key={e.id}
          evento={e}
          esUltimo={indice === eventos.length - 1}
          animada={nuevos?.has(e.id) ?? false}
          resaltada={destacados?.has(e.id) ?? false}
        />
      ))}
    </div>
  );
}
