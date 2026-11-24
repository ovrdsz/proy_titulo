"use client";

import { useState } from "react";

import type { EventoBitacora } from "@/lib/datos";
import { AccionesTicket } from "./acciones-ticket";
import { ListaAdjuntos } from "./adjuntos";
import { GaleriaFotos } from "./galeria-fotos";
import { IconoCerrar } from "./iconos";
import { iniciales } from "./layout/iniciales";
import { FotoSimulada } from "./mapa-simulado";
import { Dialogo } from "./ui/dialogo";

interface RevisionEvidenciaProps {
  codigo: string;
  evento: EventoBitacora;
  accionesPermitidas: string[];
  puedeParticipar: boolean;
  vencido?: boolean;
  diasMaximosPostergacion?: number;
  fechaVencimiento?: string;
  onCerrar: () => void;
}

export function RevisionEvidencia({
  codigo,
  evento,
  accionesPermitidas,
  puedeParticipar,
  vencido,
  diasMaximosPostergacion,
  fechaVencimiento,
  onCerrar,
}: RevisionEvidenciaProps) {
  // La evidencia solo se resuelve con conformidad o con una nueva solicitud;
  // el cierre del ticket vive en la conformidad y en la barra superior.
  const accionesRevision = accionesPermitidas.filter(
    (tipo) => tipo === "CONFORMIDAD" || tipo === "SOLICITUD_SUBSANACION",
  );
  const [resolviendo, setResolviendo] = useState(false);
  const permiteResolver =
    puedeParticipar && (accionesRevision.length > 0 || resolviendo);

  return (
    <Dialogo
      etiqueta="Evidencia de subsanación"
      onCerrar={onCerrar}
      className="items-end justify-center bg-black/40 sm:items-center sm:p-4"
    >
      <div className="modal-panel flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl border border-ink-200 bg-surface shadow-xl sm:max-h-[calc(100dvh-2rem)] sm:rounded-xl">
        <header className="flex shrink-0 items-start justify-between gap-3 border-b border-azul-100/70 bg-azul-50/60 px-4 py-3 sm:px-5">
          <div className="flex min-w-0 items-center gap-3">
            <span
              aria-hidden="true"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-azul text-[11px] font-semibold tracking-wide text-white"
            >
              {iniciales(evento.autor)}
            </span>
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-[0.08em] text-azul">
                Evidencia de subsanación
              </p>
              <h2 className="mt-0.5 text-sm font-semibold text-ink-900 wrap-break-word">
                {evento.autor}
              </h2>
              <p className="text-xs leading-snug text-ink-500 wrap-break-word">
                {evento.rol} · {evento.fecha} · {evento.hora}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCerrar}
            aria-label="Cerrar evidencia"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-ink-500 transition-colors hover:bg-ink-100 hover:text-ink-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-azul/40"
          >
            <IconoCerrar className="h-4 w-4" />
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-5 sm:py-5">
          {evento.texto ? (
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-ink-800 wrap-break-word">
              {evento.texto}
            </p>
          ) : (
            <p className="text-sm text-ink-400">
              La respuesta no incluye una descripción escrita.
            </p>
          )}

          {evento.galeria?.length ? (
            <section className="mt-5">
              <h3 className="text-xs font-semibold uppercase tracking-[0.08em] text-ink-500">
                Fotografías
              </h3>
              <div className="mt-2">
                <GaleriaFotos fotos={evento.galeria} />
              </div>
            </section>
          ) : evento.fotos?.length ? (
            <section className="mt-5">
              <h3 className="text-xs font-semibold uppercase tracking-[0.08em] text-ink-500">
                Fotografías
              </h3>
              <div className="mt-2 flex flex-wrap gap-2">
                {evento.fotos.map((foto) => (
                  <FotoSimulada key={foto} nombre={foto} />
                ))}
              </div>
            </section>
          ) : null}

          {evento.adjuntos?.length ? (
            <section className="mt-5">
              <h3 className="text-xs font-semibold uppercase tracking-[0.08em] text-ink-500">
                Antecedentes adjuntos
              </h3>
              <div className="mt-2">
                <ListaAdjuntos adjuntos={evento.adjuntos} />
              </div>
            </section>
          ) : null}

          {permiteResolver ? (
            <section className="mt-5 border-t border-ink-100 pt-4">
              <h3 className="text-sm font-semibold text-ink-900">
                Resolver subsanación
              </h3>
              <p className="mt-0.5 text-xs leading-relaxed text-ink-500">
                Revisa la evidencia y registra la decisión que corresponda.
              </p>
              <div className="mt-3">
                <AccionesTicket
                  codigo={codigo}
                  accionesPermitidas={accionesRevision}
                  puedeParticipar={puedeParticipar}
                  vencido={vencido}
                  diasMaximosPostergacion={diasMaximosPostergacion}
                  fechaVencimiento={fechaVencimiento}
                  onPanelAbierto={setResolviendo}
                  onAccionCompletada={(tipo) => {
                    if (tipo === "CONFORMIDAD") onCerrar();
                  }}
                />
              </div>
            </section>
          ) : null}
        </div>
      </div>
    </Dialogo>
  );
}
