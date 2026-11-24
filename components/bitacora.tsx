import type { EventoBitacora } from "@/lib/datos";
import { AccionesTicket } from "./acciones-ticket";
import { IconoFlechaDerecha } from "./iconos";
import { EtiquetaEstado } from "./badges/etiqueta-estado";
import { GaleriaFotos } from "./galeria-fotos";
import { ListaAdjuntos } from "./adjuntos";
import { iniciales } from "./layout/iniciales";
import { FotoSimulada } from "./mapa-simulado";
import { Chip } from "./ui/chip";

function DetalleEvento({
  evento,
  conFecha = true,
}: {
  evento: EventoBitacora;
  conFecha?: boolean;
}) {
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold text-ink-900">
          {evento.autor}
          <span className="ml-2 font-normal text-ink-400">{evento.rol}</span>
        </p>
        {conFecha ? (
          <p className="text-xs tabular-nums text-ink-400">
            {evento.hora} · {evento.fecha}
          </p>
        ) : null}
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
    </>
  );
}

function ArchivosEvento({ evento }: { evento: EventoBitacora }) {
  return (
    <>
      {evento.galeria?.length ? (
        <div className="relative z-10 mt-3">
          <GaleriaFotos fotos={evento.galeria} />
        </div>
      ) : evento.fotos?.length ? (
        <div className="relative z-10 mt-3 flex flex-wrap gap-2">
          {evento.fotos.map((f) => (
            <FotoSimulada key={f} nombre={f} />
          ))}
        </div>
      ) : null}
      {evento.adjuntos?.length ? (
        <div className="relative z-10 mt-3">
          <ListaAdjuntos adjuntos={evento.adjuntos} />
        </div>
      ) : null}
    </>
  );
}

function TarjetaEvento({
  evento,
  esUltimo,
  animada = false,
  resaltada = false,
  onRevisar,
  puedeCerrar = false,
  codigo,
  puedeParticipar = false,
}: {
  evento: EventoBitacora;
  esUltimo: boolean;
  animada?: boolean;
  resaltada?: boolean;
  onRevisar?: (evento: EventoBitacora) => void;
  puedeCerrar?: boolean;
  codigo?: string;
  puedeParticipar?: boolean;
}) {
  const esComentario =
    evento.tipo === "COMENTARIO" || evento.tipo === "CREACION";
  const esEvidencia = evento.tipo === "RESPUESTA";
  const esConformidad = evento.tipo === "CONFORMIDAD";
  const revisable = esEvidencia ? onRevisar : undefined;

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
        {esEvidencia ? (
          <div
            className={`tarjeta-evento group relative origin-left overflow-hidden rounded-xl border bg-surface shadow-tarjeta transition-[scale,border-color,box-shadow] duration-200 ease-out ${
              revisable
                ? "cursor-pointer border-azul-100 hover:scale-[1.012] hover:border-azul/35 hover:shadow-panel"
                : "border-azul-100"
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-azul-100/70 bg-azul-50/60 px-4 py-2">
              <Chip className="border-azul-100 bg-surface/80 text-azul">
                Evidencia de subsanación
              </Chip>
              <p className="text-xs tabular-nums text-ink-500">
                {evento.hora} · {evento.fecha}
              </p>
            </div>
            <div className="p-4">
              <DetalleEvento evento={evento} conFecha={false} />
              <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-azul">
                Revisar evidencia
                <IconoFlechaDerecha className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
              </span>
              {revisable ? (
                <button
                  type="button"
                  onClick={() => revisable(evento)}
                  aria-label={`Revisar evidencia de ${evento.autor}`}
                  className="absolute inset-0 cursor-pointer rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-azul/40"
                />
              ) : null}
              <ArchivosEvento evento={evento} />
            </div>
          </div>
        ) : esConformidad ? (
          <div className="tarjeta-evento overflow-hidden rounded-xl border border-verde-100 bg-surface shadow-tarjeta">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-verde-100/70 bg-verde-50/60 px-4 py-2">
              <Chip className="border-verde-100 bg-surface/80 text-verde">
                Conformidad otorgada
              </Chip>
              <p className="text-xs tabular-nums text-ink-500">
                {evento.hora} · {evento.fecha}
              </p>
            </div>
            <div className="p-4">
              <DetalleEvento evento={evento} conFecha={false} />
              <ArchivosEvento evento={evento} />
              {puedeCerrar && codigo ? (
                <div className="mt-3 border-t border-verde-100 pt-3">
                  <AccionesTicket
                    codigo={codigo}
                    accionesPermitidas={["CIERRE"]}
                    puedeParticipar={puedeParticipar}
                  />
                </div>
              ) : null}
            </div>
          </div>
        ) : (
          <div
            className={`tarjeta-evento rounded-xl border border-ink-200/70 p-4 shadow-tarjeta ${
              esComentario ? "bg-ink-50/40" : "bg-surface"
            }`}
          >
            <DetalleEvento evento={evento} />
            <ArchivosEvento evento={evento} />
          </div>
        )}
      </div>
    </div>
  );
}

export function Bitacora({
  eventos,
  nuevos,
  destacados,
  onRevisarEvidencia,
  codigo,
  accionesPermitidas = [],
  puedeParticipar = false,
}: {
  eventos: EventoBitacora[];
  nuevos?: ReadonlySet<number>;
  destacados?: ReadonlySet<number>;
  onRevisarEvidencia?: (evento: EventoBitacora) => void;
  codigo?: string;
  accionesPermitidas?: string[];
  puedeParticipar?: boolean;
}) {
  const idUltimaConformidad = [...eventos]
    .reverse()
    .find((e) => e.tipo === "CONFORMIDAD")?.id;
  const permiteCerrar =
    Boolean(codigo) &&
    puedeParticipar &&
    accionesPermitidas.includes("CIERRE");

  return (
    <div>
      {eventos.map((e, indice) => (
        <TarjetaEvento
          key={e.id}
          evento={e}
          esUltimo={indice === eventos.length - 1}
          animada={nuevos?.has(e.id) ?? false}
          resaltada={destacados?.has(e.id) ?? false}
          onRevisar={onRevisarEvidencia}
          puedeCerrar={permiteCerrar && e.id === idUltimaConformidad}
          codigo={codigo}
          puedeParticipar={puedeParticipar}
        />
      ))}
    </div>
  );
}
