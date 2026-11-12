import type { Metadata } from "next";
import { IconoAlerta, IconoReloj } from "@/components/iconos";
import { EtiquetaPrioridad } from "@/components/badges/etiqueta-prioridad";
import { EtiquetaEstado } from "@/components/badges/etiqueta-estado";
import { Bitacora } from "@/components/bitacora";
import { Tarjeta } from "@/components/ui/tarjeta";
import { ChipVencimiento } from "@/components/badges/chip-vencimiento";
import { obtenerConsultaExterna } from "@/lib/consulta-servidor";
import { formatearDiasHabiles, formatearFecha } from "@/lib/tickets";

// El enlace es de acceso restringido: no debe indexarse en buscadores.
export const metadata: Metadata = {
  title: "Consulta de ticket",
  robots: { index: false, follow: false },
};

export default async function ConsultaPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const ticket = await obtenerConsultaExterna(id);

  if (!ticket) {
    return (
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        <Tarjeta className="p-6 text-center">
          <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-full border border-rojo-100 bg-rojo-50 text-rojo">
            <IconoAlerta className="h-5 w-5" />
          </span>
          <h1 className="mt-3 text-sm font-semibold text-ink-900">
            Enlace no disponible
          </h1>
          <p className="mt-1 text-[13px] leading-relaxed text-ink-500">
            El enlace de consulta es inválido o expiró. Solicita uno nuevo al
            municipio para revisar el estado de la observación.
          </p>
        </Tarjeta>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
      <h1 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-400">
        Estado de la observación
      </h1>
      <Tarjeta className="mt-2 p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="font-mono text-lg font-semibold tracking-tight text-ink-900">
            {ticket.codigo}
          </span>
          <EtiquetaEstado estado={ticket.estado} />
          <EtiquetaPrioridad prioridad={ticket.prioridad} />
        </div>
        <p className="mt-3 text-sm leading-relaxed text-ink-700 wrap-break-word">
          {ticket.descripcion}
        </p>
        <div className="mt-4 grid gap-x-6 gap-y-3 border-t border-ink-100 pt-4 sm:grid-cols-2">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-400">
              Número de ticket
            </p>
            <p className="mt-0.5 text-[13px] font-medium text-ink-800">
              N° {ticket.numero}
            </p>
          </div>
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-400">
              Empresa
            </p>
            <p className="mt-0.5 text-[13px] font-medium text-ink-800">
              {ticket.empresa}
            </p>
          </div>
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-400">
              Área responsable
            </p>
            <p className="mt-0.5 text-[13px] font-medium text-ink-800">
              {ticket.area}
            </p>
          </div>
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-400">
              Fecha de creación
            </p>
            <p className="mt-0.5 text-[13px] font-medium tabular-nums text-ink-800">
              {ticket.fechaCreacion} · {ticket.horaCreacion}
            </p>
          </div>
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-400">
              Plazo
            </p>
            <p className="mt-0.5 flex items-center gap-1.5 text-[13px] font-medium text-ink-800">
              <IconoReloj className="h-3.5 w-3.5 text-ink-400" />
              {formatearDiasHabiles(ticket.plazoDias)}
            </p>
          </div>
        </div>
        {ticket.diasRestantes != null ? (
          <div className="mt-4 flex items-center justify-between rounded-lg border border-ink-100 bg-ink-50/70 px-4 py-2.5">
            <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-500">
              Vencimiento
            </span>
            <ChipVencimiento dias={ticket.diasRestantes} />
          </div>
        ) : null}
      </Tarjeta>

      <h2 className="mb-4 mt-8 text-sm font-semibold tracking-tight text-ink-900">
        Historial del ticket
      </h2>
      <Bitacora eventos={ticket.actuaciones ?? []} />

      <footer className="mt-10 border-t border-ink-200/60 pt-5 text-center">
        <p className="text-[11px] text-ink-400">
          Documento de consulta pública · Los datos mostrados no permiten
          modificación
        </p>
        <p className="mt-1 text-[11px] text-ink-500">
          Generado el {formatearFecha(new Date().toISOString())} · Ilustre
          Municipalidad — Departamento de Fiscalización
        </p>
      </footer>
    </main>
  );
}
