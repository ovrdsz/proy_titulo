import type { EventoBitacora } from "@/lib/datos";
import { EtiquetaEstado } from "./badges/etiqueta-estado";
import { GaleriaFotos } from "./galeria-fotos";
import { ListaAdjuntos } from "./adjuntos";
import { iniciales } from "./layout/iniciales";
import { FotoSimulada } from "./mapa-simulado";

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
  const esComentario =
    evento.tipo === "COMENTARIO" || evento.tipo === "CREACION";

  return (
    <div
      data-evento-id={evento.id}
      className={`flex gap-4 ${animada ? "evento-entrada" : ""} ${
        resaltada ? "evento-destacado" : ""
      }`}
    >
      <div className="flex flex-col items-center">
        <span
          aria-hidden="true"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-ink-100 text-[10px] font-semibold tracking-wide text-ink-600 ring-1 ring-ink-200/70"
        >
          {iniciales(evento.autor)}
        </span>
        {esUltimo ? null : <div className="w-0.5 flex-1 bg-ink-100" />}
      </div>
      <div className="min-w-0 flex-1 pb-7">
        <div
          className={`tarjeta-evento rounded-xl border border-ink-200/70 p-4 shadow-tarjeta ${
            esComentario ? "bg-ink-50/40" : "bg-surface"
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-semibold text-ink-900">
              {evento.autor}
              <span className="ml-2 font-normal text-ink-400">{evento.rol}</span>
            </p>
            <p className="text-xs tabular-nums text-ink-400">
              {evento.hora} · {evento.fecha}
            </p>
          </div>
          {evento.estadoDesde &&
          evento.estadoHasta &&
          evento.estadoDesde !== evento.estadoHasta ? (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <EtiquetaEstado estado={evento.estadoDesde} />
              <span className="text-ink-300">→</span>
              <EtiquetaEstado estado={evento.estadoHasta} />
            </div>
          ) : null}
          {evento.texto ? (
            <p className="mt-2 text-sm leading-relaxed text-ink-700 wrap-break-word">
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
