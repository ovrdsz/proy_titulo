import Link from "next/link";
import { redirect } from "next/navigation";

import { EtiquetaEstado } from "@/components/badges/etiqueta-estado";
import { EtiquetaPrioridad } from "@/components/badges/etiqueta-prioridad";
import { Bitacora } from "@/components/bitacora";
import { BotonImprimir } from "@/components/boton-imprimir";
import { GaleriaFotos } from "@/components/galeria-fotos";
import { ListaAdjuntos } from "@/components/adjuntos";
import { IconoCheckCircular, IconoVolver } from "@/components/iconos";
import { MarcoReporte } from "@/components/marco-reporte";
import { verificarSesion } from "@/lib/sesion";
import { obtenerTicket } from "@/lib/tickets-servidor";
import { formatearDiasHabiles, formatearFecha } from "@/lib/tickets";

function Dato({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-400">
        {label}
      </p>
      <p className="mt-0.5 text-[13px] font-medium text-ink-800">{value}</p>
    </div>
  );
}

export default async function ImprimirTicketPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await verificarSesion();

  const { id } = await params;
  const ticket = await obtenerTicket(id);
  if (!ticket) redirect("/tickets");

  const generadoEl = formatearFecha(new Date().toISOString());

  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-8 print:max-w-none print:px-0 print:py-0">
      <MarcoReporte
        encabezado={
          <>
            <span>Ilustre Municipalidad · Departamento de Fiscalización</span>
            <span>Generado el {generadoEl}</span>
          </>
        }
        pie={
          <>
            <span>
              Plataforma de Fiscalización de Contratos · Ticket {ticket.codigo}
            </span>
            <span>Historial oficial</span>
          </>
        }
      >
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link
          href={`/tickets/${ticket.codigo}`}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-500 transition-colors hover:text-ink-800"
        >
          <IconoVolver className="h-3.5 w-3.5" />
          Volver al ticket
        </Link>
        <BotonImprimir />
      </div>

      <header className="mt-6 border-b border-ink-200 pb-4 print:mt-0">
        <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-500 print:hidden">
          Ilustre Municipalidad · Departamento de Fiscalización
        </p>
        <h1 className="mt-1 text-xl font-semibold tracking-tight text-ink-900">
          Reporte de ticket {ticket.codigo}
        </h1>
        <p className="mt-1 text-[11px] text-ink-400 print:hidden">
          Generado el {generadoEl}
        </p>
      </header>

      <section className="mt-5">
        <div className="flex flex-wrap items-center gap-2">
          <EtiquetaEstado estado={ticket.estado} />
          <EtiquetaPrioridad prioridad={ticket.prioridad} />
        </div>
        <p className="mt-3 text-sm leading-relaxed text-ink-700 wrap-break-word">
          {ticket.descripcion}
        </p>
        <div className="mt-4 grid gap-x-6 gap-y-3 border-t border-ink-100 pt-4 sm:grid-cols-2">
          <Dato label="Número" value={`N° ${ticket.numero}`} />
          <Dato label="Empresa" value={ticket.empresa} />
          <Dato label="Área responsable" value={ticket.area} />
          <Dato label="Supervisores actuales de la empresa" value={ticket.supervisor} />
          <Dato label="Respondieron" value={(ticket.respondidoPor ?? []).map((s) => s.nombre).join(", ") || "Sin respuestas de empresa"} />
          <Dato label="Creado por" value={ticket.creador} />
          <Dato
            label="Fecha de creación"
            value={`${ticket.fechaCreacion} · ${ticket.horaCreacion}`}
          />
          <Dato
            label="Plazo para subsanar"
            value={formatearDiasHabiles(ticket.plazoDias)}
          />
          <Dato label="Fecha de vencimiento" value={ticket.fechaVencimiento} />
          {ticket.fechaCierre ? (
            <Dato label="Fecha de cierre" value={ticket.fechaCierre} />
          ) : null}
          <Dato
            label="Dirección"
            value={
              [ticket.direccion, ticket.sector].filter(Boolean).join(" · ") ||
              "—"
            }
          />
          <Dato label="Referencia" value={ticket.referencia} />
          <Dato label="Coordenadas" value={ticket.coordenadas} />
        </div>
      </section>

      {ticket.constanciaCierre ? (
        <section className="mt-6 rounded-lg border border-verde-100 bg-verde-50/40 p-4">
          <div className="flex items-center gap-2">
            <IconoCheckCircular className="h-4 w-4 text-verde" />
            <p className="text-[13px] font-semibold text-ink-900">
              Constancia de cierre y conformidad
            </p>
          </div>
          <p className="mt-1 text-[11px] text-ink-500">
            Conformidad otorgada por {ticket.constanciaCierre.quien} ·{" "}
            {ticket.constanciaCierre.cuando}
          </p>
          {ticket.constanciaCierre.comentario ? (
            <p className="mt-2 text-[13px] italic leading-relaxed text-ink-600 wrap-break-word">
              “{ticket.constanciaCierre.comentario}”
            </p>
          ) : null}
        </section>
      ) : null}

      {ticket.fotos?.length ? (
        <section className="mt-6">
          <h2 className="mb-3 break-after-avoid text-sm font-semibold text-ink-900">
            Fotografías iniciales
          </h2>
          <GaleriaFotos fotos={ticket.fotos} />
        </section>
      ) : null}

      {ticket.adjuntos?.length ? (
        <section className="mt-6">
          <h2 className="mb-3 break-after-avoid text-sm font-semibold text-ink-900">
            Antecedentes
          </h2>
          <ListaAdjuntos adjuntos={ticket.adjuntos} />
        </section>
      ) : null}

      <section className="mt-6">
        <h2 className="mb-4 break-after-avoid text-sm font-semibold text-ink-900">
          Historial del ticket
        </h2>
        <Bitacora eventos={ticket.actuaciones ?? []} />
      </section>

      <footer className="mt-8 border-t border-ink-200 pt-4 text-center text-[10px] text-ink-400 print:hidden">
        Documento generado desde la Plataforma de Fiscalización de Contratos ·
        Los antecedentes aquí expuestos forman parte del historial oficial del
        ticket {ticket.codigo}
      </footer>
      </MarcoReporte>
    </main>
  );
}
