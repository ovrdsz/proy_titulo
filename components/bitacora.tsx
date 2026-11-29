import type { EventoBitacora } from "@/lib/datos";
import { AccionesTicket } from "./acciones-ticket";
import { IconoFlechaDerecha } from "./iconos";
import { EtiquetaEstado } from "./badges/etiqueta-estado";
import { GaleriaFotos } from "./galeria-fotos";
import { ListaAdjuntos } from "./adjuntos";
import { iniciales } from "./layout/iniciales";
import { FotoSimulada } from "./mapa-simulado";
import { Chip } from "./ui/chip";

function cambioDeEstado(evento: EventoBitacora) {
  return Boolean(
    evento.estadoDesde &&
      evento.estadoHasta &&
      evento.estadoDesde !== evento.estadoHasta,
  );
}

const PLAZO_EXTENDIDO =
  /^Plazo extendido: (\d+) (día hábil|días hábiles) desde la fecha de la solicitud\. Vencimiento anterior: (\d{2}-\d{2}-\d{4})\. Nuevo vencimiento: (\d{2}-\d{2}-\d{4})\.$/;

function separarPlazo(texto: string) {
  const bloques = texto.trimEnd().split("\n\n");
  const plazo = bloques.at(-1)?.match(PLAZO_EXTENDIDO);
  if (!plazo) return null;
  return {
    nota: bloques.slice(0, -1).join("\n\n").trim(),
    plazo: `${plazo[1]} ${plazo[2]}`,
    anterior: plazo[3],
    nuevo: plazo[4],
  };
}

function separarEdicion(texto: string) {
  const [encabezado, ...filas] = texto.trim().split("\n");
  if (encabezado !== "Se editó el ticket:") return null;

  const cambios: { campo: string; anterior: string; nuevo: string }[] = [];
  for (const fila of filas) {
    const cambio = /^- (.+?): ([\s\S]*) → ([\s\S]*)$/.exec(fila);
    if (!cambio) return null;
    cambios.push({ campo: cambio[1], anterior: cambio[2], nuevo: cambio[3] });
  }
  return cambios.length > 0 ? cambios : null;
}

function ContenidoEvento({ texto }: { texto: string }) {
  const plazo = separarPlazo(texto);
  if (plazo) {
    return (
      <div className="mt-3">
        {plazo.nota ? (
          <p className="text-sm leading-relaxed text-ink-700 wrap-break-word whitespace-pre-line">
            {plazo.nota}
          </p>
        ) : null}
        <dl className="mt-3 grid gap-x-4 gap-y-3 border-t border-azul-100/70 pt-3 sm:grid-cols-3">
          <div>
            <dt className="text-xs font-medium text-ink-500">
              Plazo extendido
            </dt>
            <dd className="text-sm font-semibold tabular-nums text-ink-900">
              {plazo.plazo}
            </dd>
            <dd className="text-xs text-ink-500">
              desde la fecha de la solicitud
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-ink-500">
              Vencimiento anterior
            </dt>
            <dd className="text-sm font-semibold tabular-nums text-ink-900">
              {plazo.anterior}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-ink-500">
              Nuevo vencimiento
            </dt>
            <dd className="text-sm font-semibold tabular-nums text-ink-900">
              {plazo.nuevo}
            </dd>
          </div>
        </dl>
      </div>
    );
  }

  const cambios = separarEdicion(texto);
  if (cambios) {
    return (
      <div className="mt-3">
        <p className="text-sm font-semibold text-ink-900">Se editó el ticket</p>
        <dl className="mt-2 space-y-4">
          {cambios.map((cambio) => (
            <div key={cambio.campo} className="text-sm">
              <dt className="font-medium text-ink-700">{cambio.campo}</dt>
              <dd className="mt-1.5 grid gap-x-6 gap-y-2 sm:grid-cols-2">
                <div>
                  <p className="text-xs font-medium text-ink-400">Antes</p>
                  <p className="mt-0.5 text-ink-500 wrap-break-word">
                    {cambio.anterior}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium text-ink-400">Después</p>
                  <p className="mt-0.5 font-medium text-ink-900 wrap-break-word">
                    {cambio.nuevo}
                  </p>
                </div>
              </dd>
            </div>
          ))}
        </dl>
      </div>
    );
  }

  return (
    <p className="mt-2 text-sm leading-relaxed text-ink-700 wrap-break-word whitespace-pre-line">
      {texto}
    </p>
  );
}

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
        <p className="text-sm font-bold text-ink-900">
          {evento.autor}
          <span className="ml-2 font-normal text-ink-400">{evento.rol}</span>
        </p>
        {conFecha ? (
          <p className="text-xs tabular-nums text-ink-400">
            {evento.hora} · {evento.fecha}
          </p>
        ) : null}
      </div>
      {cambioDeEstado(evento) && evento.estadoDesde && evento.estadoHasta ? (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <EtiquetaEstado
            estado={evento.estadoDesde}
            className="whitespace-normal"
          />
          <span className="text-ink-300">→</span>
          <EtiquetaEstado
            estado={evento.estadoHasta}
            className="whitespace-normal"
          />
        </div>
      ) : null}
      {evento.texto ? <ContenidoEvento texto={evento.texto} /> : null}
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
  onRevisarConformidad,
  accionesConformidad = [],
  codigo,
  puedeParticipar = false,
}: {
  evento: EventoBitacora;
  esUltimo: boolean;
  animada?: boolean;
  resaltada?: boolean;
  onRevisar?: (evento: EventoBitacora) => void;
  onRevisarConformidad?: (evento: EventoBitacora) => void;
  accionesConformidad?: string[];
  codigo?: string;
  puedeParticipar?: boolean;
}) {
  const esComentario =
    evento.tipo === "COMENTARIO" || evento.tipo === "CREACION";
  const esEvidencia = evento.tipo === "RESPUESTA";
  const esConformidad = evento.tipo === "CONFORMIDAD";
  const esCambio = cambioDeEstado(evento);
  const revisable = esEvidencia ? onRevisar : undefined;
  const revisableConformidad = esConformidad
    ? onRevisarConformidad
    : undefined;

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
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-ink-100 text-[10px] font-bold tracking-wide text-ink-600 ring-2 ring-ink-200/80"
        >
          {iniciales(evento.autor)}
        </span>
        {esUltimo ? null : <div className="w-0.5 flex-1 bg-ink-100" />}
      </div>
      <div className="min-w-0 flex-1 pb-7">
        {esEvidencia ? (
          <div
            className={`tarjeta-evento group relative origin-left overflow-hidden rounded-xl border-2 bg-surface shadow-tarjeta transition-[scale,border-color,box-shadow] duration-200 ease-out ${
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
              {revisable ? (
                <span className="mt-3 inline-flex items-center gap-1 rounded-lg border border-azul/25 bg-surface px-2.5 py-1 text-xs font-semibold text-azul shadow-tarjeta transition-colors group-hover:border-azul/45 group-hover:bg-azul-50/60">
                  Revisar evidencia
                  <IconoFlechaDerecha className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
                </span>
              ) : null}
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
          <div
            className={`tarjeta-evento group relative overflow-hidden rounded-xl border-2 bg-surface shadow-tarjeta transition-[scale,border-color,box-shadow] duration-200 ease-out ${
              revisableConformidad
                ? "cursor-pointer border-verde-100 hover:scale-[1.012] hover:border-verde/35 hover:shadow-panel"
                : "border-verde-100"
            }`}
          >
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
              {revisableConformidad ? (
                <span className="mt-3 inline-flex items-center gap-1 rounded-lg border border-verde-200 bg-surface px-2.5 py-1 text-xs font-semibold text-verde shadow-tarjeta transition-colors group-hover:border-verde/35 group-hover:bg-verde-50/60">
                  Ver conformidad
                  <IconoFlechaDerecha className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
                </span>
              ) : null}
              {revisableConformidad ? (
                <button
                  type="button"
                  onClick={() => revisableConformidad(evento)}
                  aria-label={`Ver conformidad de ${evento.autor}`}
                  className="absolute inset-0 cursor-pointer rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-verde/40"
                />
              ) : null}
              <ArchivosEvento evento={evento} />
              {accionesConformidad.length > 0 && codigo ? (
                <div className="relative z-10 mt-3 border-t border-verde-100 pt-3">
                  <AccionesTicket
                    codigo={codigo}
                    accionesPermitidas={accionesConformidad}
                    puedeParticipar={puedeParticipar}
                  />
                </div>
              ) : null}
            </div>
          </div>
        ) : (
          <div
            className={`tarjeta-evento rounded-xl border-2 p-4 shadow-tarjeta ${
              esCambio
                ? "border-azul-100/80 bg-azul-50/25"
                : esComentario
                  ? "border-ink-200/80 bg-ink-50/40"
                  : "border-ink-200/80 bg-surface"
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
  onRevisarConformidad,
  codigo,
  accionesPermitidas = [],
  puedeParticipar = false,
}: {
  eventos: EventoBitacora[];
  nuevos?: ReadonlySet<number>;
  destacados?: ReadonlySet<number>;
  onRevisarEvidencia?: (evento: EventoBitacora) => void;
  onRevisarConformidad?: (evento: EventoBitacora) => void;
  codigo?: string;
  accionesPermitidas?: string[];
  puedeParticipar?: boolean;
}) {
  const idUltimaConformidad = [...eventos]
    .reverse()
    .find((e) => e.tipo === "CONFORMIDAD")?.id;
  const accionesConformidad =
    codigo && puedeParticipar
      ? accionesPermitidas.filter(
          (tipo) => tipo === "SOLICITUD_SUBSANACION" || tipo === "CIERRE",
        )
      : [];

  return (
    <div>
      {eventos.map((e, indice) => {
        const esUltimaConformidad = e.id === idUltimaConformidad;
        return (
          <TarjetaEvento
            key={e.id}
            evento={e}
            esUltimo={indice === eventos.length - 1}
            animada={nuevos?.has(e.id) ?? false}
            resaltada={destacados?.has(e.id) ?? false}
            onRevisar={onRevisarEvidencia}
            onRevisarConformidad={
              esUltimaConformidad ? onRevisarConformidad : undefined
            }
            accionesConformidad={
              esUltimaConformidad ? accionesConformidad : []
            }
            codigo={codigo}
            puedeParticipar={puedeParticipar}
          />
        );
      })}
    </div>
  );
}
