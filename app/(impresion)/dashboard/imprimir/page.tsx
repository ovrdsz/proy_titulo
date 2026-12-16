import Link from "next/link";
import Image from "next/image";
import { EtiquetaEstado } from "@/components/badges/etiqueta-estado";
import { EtiquetaPrioridad } from "@/components/badges/etiqueta-prioridad";
import { Bitacora } from "@/components/bitacora";
import { BotonImprimir } from "@/components/boton-imprimir";
import { ListaAdjuntos } from "@/components/adjuntos";
import { BarraDistribucion } from "@/components/graficos";
import { IconoCheckCircular, IconoVolver } from "@/components/iconos";
import { MarcoReporte } from "@/components/marco-reporte";
import type { SegmentoDistribucion } from "@/lib/datos";
import { etiquetaEmpresaFiltro } from "@/lib/contratos";
import { listarSupervisoresRespuesta } from "@/lib/admin-servidor";
import { listarEmpresas } from "@/lib/contratos-servidor";
import { verificarSesion } from "@/lib/sesion";
import {
  construirQueryDashboard,
  ETIQUETA_PERIODO,
  etiquetaRango,
  filtrosTicketsDesdeDashboard,
  formatearDiasHabiles,
  formatearFecha,
  formatearPromedioDias,
  normalizarAlcance,
  normalizarPeriodo,
  type FiltrosDashboard,
  type FotoTicket,
  type TicketConFotos,
} from "@/lib/tickets";
import { obtenerIndicadores, obtenerTicketsDetallados } from "@/lib/tickets-servidor";

function Dato({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-400">
        {label}
      </p>
      <p className="mt-0.5 text-[13px] font-medium text-ink-800 wrap-break-word">
        {value}
      </p>
    </div>
  );
}

function IndicadorImprimible({
  label,
  value,
}: {
  label: string;
  value: string | number;
}) {
  return (
    <div className="rounded-lg border border-ink-200 bg-surface px-3.5 py-2.5">
      <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-400">
        {label}
      </p>
      <p className="mt-1 text-lg font-semibold tabular-nums text-ink-900">
        {value}
      </p>
    </div>
  );
}

/** Listado en pantallas angostas: la tabla de siete columnas queda para
 * escritorio e impresión. */
function ListadoTicketsMovil({ tickets }: { tickets: TicketConFotos[] }) {
  return (
    <ul className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:hidden print:hidden">
      {tickets.map((t) => (
        <li
          key={t.codigo}
          className="min-w-0 rounded-lg border border-ink-200 bg-surface p-3.5"
        >
          <div className="flex items-start justify-between gap-2">
            <p className="font-mono text-xs font-semibold text-ink-900">
              {t.codigo}
            </p>
            <EtiquetaPrioridad prioridad={t.prioridad} />
          </div>
          <p className="mt-1.5 text-sm font-medium leading-snug text-ink-800 wrap-break-word">
            {t.empresa}
          </p>
          <p className="mt-0.5 text-xs leading-snug text-ink-500 wrap-break-word">
            {t.area} · {t.supervisor}
          </p>
          <div className="mt-2.5">
            <EtiquetaEstado
              estado={t.estado}
              className="whitespace-normal py-1 text-[10px] leading-tight"
            />
          </div>
          <dl className="mt-3 grid grid-cols-3 gap-2 border-t border-ink-100 pt-2.5">
            <div className="min-w-0">
              <dt className="text-[10px] font-semibold uppercase tracking-[0.06em] text-ink-400">
                Creación
              </dt>
              <dd className="mt-0.5 whitespace-nowrap text-[11px] tabular-nums text-ink-700">
                {t.fechaCreacion}
              </dd>
            </div>
            <div className="min-w-0">
              <dt className="text-[10px] font-semibold uppercase tracking-[0.06em] text-ink-400">
                Vencimiento
              </dt>
              <dd className="mt-0.5 whitespace-nowrap text-[11px] tabular-nums text-ink-700">
                {t.fechaVencimiento}
              </dd>
            </div>
            <div className="min-w-0">
              <dt className="text-[10px] font-semibold uppercase tracking-[0.06em] text-ink-400">
                Cierre
              </dt>
              <dd className="mt-0.5 whitespace-nowrap text-[11px] tabular-nums text-ink-700">
                {t.fechaCierre ?? "—"}
              </dd>
            </div>
          </dl>
        </li>
      ))}
    </ul>
  );
}

/** Fotografías del reporte: sin visor interactivo, para no hidratar una galería
 * por ticket en documentos de cientos de fichas. */
function FotosReporte({ fotos }: { fotos: FotoTicket[] }) {
  return (
    <div className="grid grid-cols-2 gap-2">
      {fotos.map((foto) => (
        <Image
          key={foto.id}
          src={foto.url}
          alt={foto.nombre}
          width={320}
          height={160}
          unoptimized
          className="h-20 w-full rounded-lg border border-ink-200/70 object-cover"
        />
      ))}
    </div>
  );
}

export default async function ImprimirDashboardPage({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  await verificarSesion();

  const params = (await searchParams) ?? {};
  const valor = (clave: string) => {
    const dato = params[clave];
    return typeof dato === "string" ? dato : "";
  };

  const filtros: FiltrosDashboard = {
    periodo: normalizarPeriodo(valor("periodo")),
    desde: valor("desde"),
    hasta: valor("hasta"),
    empresa: valor("empresa"),
    area: valor("area"),
    estado: valor("estado"),
    supervisor: valor("supervisor"),
  };

  const periodo = normalizarPeriodo(filtros.periodo);
  const alcance = normalizarAlcance(valor("alcance"));
  const filtrosTickets = filtrosTicketsDesdeDashboard(filtros);
  const [indicadores, { tickets }, empresas, supervisores] = await Promise.all([
    obtenerIndicadores(filtrosTickets),
    obtenerTicketsDetallados(filtrosTickets, alcance),
    filtros.empresa ? listarEmpresas() : Promise.resolve([]),
    filtros.supervisor ? listarSupervisoresRespuesta() : Promise.resolve([]),
  ]);
  const { total, porEstado, vencidos, respondidos, tiempoRespuesta, tiempoCierre } =
    indicadores;

  const queryRetorno = construirQueryDashboard(filtros);
  const generadoEl = formatearFecha(new Date().toISOString());
  const etiquetaPeriodo =
    periodo === "personalizado"
      ? etiquetaRango(filtros.desde, filtros.hasta)
      : filtrosTickets.fecha_desde
        ? `${ETIQUETA_PERIODO[periodo]} (desde ${formatearFecha(filtrosTickets.fecha_desde)})`
        : ETIQUETA_PERIODO[periodo];

  const segmentos: SegmentoDistribucion[] = [
    { label: "Abiertos", valor: porEstado.ABIERTO, color: "bg-azul" },
    {
      label: "Pendientes de revisión",
      valor: porEstado.RESPONDIDO,
      color: "bg-amarillo",
    },
    {
      label: "Requiere nueva subsanación",
      valor: porEstado.REQUIERE_NUEVA_SUBSANACION,
      color: "bg-rojo-300",
    },
    {
      label: "Vencidos sin respuesta",
      valor: porEstado.VENCIDO,
      color: "bg-rojo",
    },
    {
      label: "Subsanados conforme",
      valor: porEstado.SUBSANADO_CONFORME,
      color: "bg-verde",
    },
    { label: "Cerrados", valor: porEstado.CERRADO, color: "bg-ink-200" },
  ];

  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-6 sm:px-6 sm:py-8 print:max-w-none print:px-0 print:py-0">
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
              Plataforma de Fiscalización de Contratos · Reporte de gestión
            </span>
            <span>
              {alcance === "detalle" ? "Detalle completo" : "Resumen (tabla)"}
            </span>
          </>
        }
      >
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link
          href={`/dashboard${queryRetorno}`}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-500 transition-colors hover:text-ink-800"
        >
          <IconoVolver className="h-3.5 w-3.5" />
          Volver a reportes
        </Link>
        <BotonImprimir className="min-h-10 sm:min-h-8" />
      </div>

      <header className="mt-5 border-b border-ink-200 pb-4 sm:mt-6 print:mt-0">
        <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-500 print:hidden">
          Ilustre Municipalidad · Departamento de Fiscalización
        </p>
        <h1 className="mt-1 text-xl font-semibold tracking-tight text-ink-900">
          Reporte de gestión de fiscalización
        </h1>
        <p className="mt-1 text-[11px] text-ink-400 print:hidden">
          Generado el {generadoEl}
        </p>
      </header>

      <section className="mt-5">
        <h2 className="break-after-avoid text-sm font-semibold text-ink-900">
          Criterios y periodo consultado
        </h2>
        <div className="mt-3 grid grid-cols-1 gap-x-6 gap-y-3 rounded-lg border border-ink-200 bg-surface p-4 min-[420px]:grid-cols-2 lg:grid-cols-3">
          <Dato label="Periodo consultado" value={etiquetaPeriodo} />
          <Dato
            label="Empresa"
            value={etiquetaEmpresaFiltro(filtros.empresa ?? "", empresas)}
          />
          <Dato label="Área responsable" value={filtros.area || "Todas"} />
          <Dato
            label="Estado"
            value={
              filtros.estado ? filtros.estado.replaceAll("_", " ") : "Todos"
            }
          />
          <Dato label="Supervisor que respondió" value={supervisores.find((s) => String(s.id) === filtros.supervisor || s.nombre === filtros.supervisor)?.nombre || (filtros.supervisor ? "Supervisor seleccionado" : "Todos")} />
          <Dato
            label="Contenido"
            value={alcance === "detalle" ? "Detalle completo" : "Resumen (tabla)"}
          />
        </div>
      </section>

      <section className="mt-6">
        <h2 className="break-after-avoid text-sm font-semibold text-ink-900">
          Indicadores generales
        </h2>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          <IndicadorImprimible label="Total de tickets" value={total} />
          <IndicadorImprimible
            label="Tickets abiertos"
            value={porEstado.ABIERTO}
          />
          <IndicadorImprimible
            label="Respondidos"
            value={respondidos}
          />
          <IndicadorImprimible
            label="Pendientes de revisión"
            value={porEstado.RESPONDIDO}
          />
          <IndicadorImprimible
            label="Requiere subsanación"
            value={porEstado.REQUIERE_NUEVA_SUBSANACION}
          />
          <IndicadorImprimible
            label="Tickets vencidos"
            value={vencidos}
          />
          <IndicadorImprimible
            label="Subsanados conforme"
            value={porEstado.SUBSANADO_CONFORME}
          />
          <IndicadorImprimible
            label="Tickets cerrados"
            value={porEstado.CERRADO}
          />
          <IndicadorImprimible
            label="Tiempo prom. respuesta"
            value={formatearPromedioDias(tiempoRespuesta)}
          />
          <IndicadorImprimible
            label="Tiempo prom. cierre"
            value={formatearPromedioDias(tiempoCierre)}
          />
        </div>
        <div className="mt-4 rounded-lg border border-ink-200 bg-surface p-4">
          <p className="mb-3 text-xs font-semibold text-ink-700">
            Distribución por estado
          </p>
          <BarraDistribucion segmentos={segmentos} />
        </div>
      </section>

      <section className="mt-6">
        <h2 className="break-after-avoid text-sm font-semibold text-ink-900">
          Listado de tickets ({tickets.length})
        </h2>
        {tickets.length === 0 ? (
          <p className="mt-2 rounded-lg border border-ink-200 bg-surface px-4 py-6 text-center text-xs text-ink-400">
            No se encontraron tickets con los filtros aplicados.
          </p>
        ) : (
          <>
            <ListadoTicketsMovil tickets={tickets} />
            <div className="mt-3 hidden overflow-hidden rounded-lg border border-ink-200 bg-surface lg:block print:block">
              <table className="w-full border-collapse text-left text-xs">
              <thead className="bg-ink-50/70">
                <tr>
                  <th className="whitespace-nowrap px-3 py-2.5 text-[10px] font-semibold uppercase tracking-[0.06em] text-ink-500">
                    Código
                  </th>
                  <th className="px-3 py-2.5 text-[10px] font-semibold uppercase tracking-[0.06em] text-ink-500">
                    Empresa / Área / Responsable
                  </th>
                  <th className="px-3 py-2.5 text-[10px] font-semibold uppercase tracking-[0.06em] text-ink-500">
                    Estado
                  </th>
                  <th className="px-3 py-2.5 text-[10px] font-semibold uppercase tracking-[0.06em] text-ink-500">
                    Prioridad
                  </th>
                  <th className="whitespace-nowrap px-3 py-2.5 text-[10px] font-semibold uppercase tracking-[0.06em] text-ink-500">
                    Creación
                  </th>
                  <th className="whitespace-nowrap px-3 py-2.5 text-[10px] font-semibold uppercase tracking-[0.06em] text-ink-500">
                    Vencimiento
                  </th>
                  <th className="whitespace-nowrap px-3 py-2.5 text-[10px] font-semibold uppercase tracking-[0.06em] text-ink-500">
                    Cierre
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-100">
                {tickets.map((t) => (
                  <tr key={t.codigo} className="break-inside-avoid">
                    <td className="whitespace-nowrap px-3 py-2.5 align-middle font-mono text-[11px] font-medium text-ink-800">
                      {t.codigo}
                    </td>
                    <td className="px-3 py-2.5 align-middle">
                      <p className="text-[11px] font-medium leading-snug text-ink-800">
                        {t.empresa}
                      </p>
                      <p className="mt-0.5 text-[10px] leading-snug text-ink-500">
                        {t.area} · {t.supervisor}
                      </p>
                    </td>
                    <td className="px-3 py-2.5 align-middle">
                      <EtiquetaEstado
                        estado={t.estado}
                        className="max-w-36 whitespace-normal py-1 text-[10px] leading-tight"
                      />
                    </td>
                    <td className="px-3 py-2.5 align-middle">
                      <EtiquetaPrioridad prioridad={t.prioridad} />
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 align-middle text-[11px] tabular-nums text-ink-700">
                      {t.fechaCreacion}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 align-middle text-[11px] tabular-nums text-ink-700">
                      {t.fechaVencimiento}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 align-middle text-[11px] tabular-nums text-ink-700">
                      {t.fechaCierre ?? "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          </>
        )}
      </section>

      {alcance === "detalle" && tickets.length > 0 ? (
        <section className="mt-6 space-y-4 sm:mt-8 sm:space-y-6">
          <h2 className="break-after-avoid text-sm font-semibold text-ink-900">
            Detalle de tickets, observaciones y antecedentes de subsanación
          </h2>
          {tickets.map((ticket) => (
            <article
              key={ticket.codigo}
              className="rounded-xl border border-ink-200 bg-surface p-4 sm:p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ink-100 pb-3 break-after-avoid">
                <div>
                  <h3 className="font-mono text-base font-semibold text-ink-900">
                    {ticket.codigo}
                  </h3>
                  <p className="text-xs text-ink-500">
                    N° {ticket.numero} · {ticket.empresa} ({ticket.contrato})
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <EtiquetaEstado estado={ticket.estado} />
                  <EtiquetaPrioridad prioridad={ticket.prioridad} />
                </div>
              </div>

              <p className="mt-3 text-sm leading-relaxed text-ink-700 wrap-break-word">
                {ticket.descripcion}
              </p>

              <div className="mt-4 grid gap-x-6 gap-y-3 border-t border-ink-100 pt-4 sm:grid-cols-2 lg:grid-cols-3">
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
                <Dato
                  label="Fecha de vencimiento"
                  value={ticket.fechaVencimiento}
                />
                <Dato
                  label="Fecha de cierre"
                  value={ticket.fechaCierre ?? "Pendiente"}
                />
                <Dato
                  label="Ubicación"
                  value={
                    [ticket.direccion, ticket.sector]
                      .filter(Boolean)
                      .join(" · ") || "—"
                  }
                />
              </div>

              {ticket.constanciaCierre ? (
                <div className="mt-4 rounded-lg border border-verde-100 bg-verde-50/40 p-3.5">
                  <div className="flex items-center gap-2">
                    <IconoCheckCircular className="h-4 w-4 text-verde" />
                    <p className="text-xs font-semibold text-ink-900">
                      Constancia de cierre y conformidad
                    </p>
                  </div>
                  <p className="mt-1 text-[11px] text-ink-500">
                    Conformidad otorgada por {ticket.constanciaCierre.quien} ·{" "}
                    {ticket.constanciaCierre.cuando}
                  </p>
                  {ticket.constanciaCierre.comentario ? (
                    <p className="mt-1.5 text-xs italic leading-relaxed text-ink-600 wrap-break-word">
                      “{ticket.constanciaCierre.comentario}”
                    </p>
                  ) : null}
                </div>
              ) : null}

              {ticket.fotos?.length ? (
                <div className="mt-4 border-t border-ink-100 pt-4">
                  <h4 className="mb-2.5 text-xs font-semibold text-ink-900">
                    Fotografías iniciales
                  </h4>
                  <FotosReporte fotos={ticket.fotos} />
                </div>
              ) : null}

              {ticket.adjuntos?.length ? (
                <div className="mt-4 border-t border-ink-100 pt-4">
                  <h4 className="mb-2.5 text-xs font-semibold text-ink-900">
                    Antecedentes
                  </h4>
                  <ListaAdjuntos adjuntos={ticket.adjuntos} />
                </div>
              ) : null}

              <div className="mt-4 border-t border-ink-100 pt-4">
                <h4 className="mb-3 text-xs font-semibold text-ink-900">
                  Observaciones, respuestas y antecedentes de subsanación
                </h4>
                <Bitacora eventos={ticket.actuaciones ?? []} />
              </div>
            </article>
          ))}
        </section>
      ) : null}

      <footer className="mt-8 border-t border-ink-200 pt-4 text-center text-[10px] text-ink-400 print:hidden">
        Documento generado desde la Plataforma de Fiscalización de Contratos ·
        Los antecedentes aquí expuestos forman parte del reporte oficial de
        gestión municipal
      </footer>
      </MarcoReporte>
    </main>
  );
}
