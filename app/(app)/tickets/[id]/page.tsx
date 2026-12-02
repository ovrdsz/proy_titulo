import Link from "next/link";
import { redirect } from "next/navigation";
import { MapaReferencial } from "@/components/mapa-simulado";
import { GaleriaFotos } from "@/components/galeria-fotos";
import { ListaAdjuntos } from "@/components/adjuntos";
import {
  IconoAlerta,
  IconoCamara,
  IconoVolver,
  IconoCheckCircular,
  IconoImprimir,
  IconoLapiz,
} from "@/components/iconos";
import { EtiquetaPrioridad } from "@/components/badges/etiqueta-prioridad";
import { EtiquetaEstado } from "@/components/badges/etiqueta-estado";
import { AccionesTicket } from "@/components/acciones-ticket";
import { BitacoraEnVivo } from "@/components/bitacora-en-vivo";
import { BotonEnlaceConsulta } from "@/components/boton-enlace-consulta";
import { ProveedorActuaciones } from "@/components/puente-actuaciones";
import { RegistrarVistaTicket } from "@/components/registrar-vista-ticket";
import { BotonEnlace } from "@/components/ui/boton-enlace";
import { CabeceraPagina } from "@/components/ui/cabecera-pagina";
import { Tarjeta, TarjetaBody, TarjetaHeader } from "@/components/ui/tarjeta";
import {
  esAutorizado,
  rolInterfaz,
  verificarSesion,
} from "@/lib/sesion";
import { obtenerTicket } from "@/lib/tickets-servidor";
import { formatearMonto } from "@/lib/contratos";
import {
  formatearDias,
  formatearDiasHabiles,
  type TicketConFotos,
} from "@/lib/tickets";

function TarjetaVencimiento({
  ticket,
  className = "",
}: {
  ticket: TicketConFotos;
  className?: string;
}) {
  const vencido = ticket.diasRestantes != null && ticket.diasRestantes < 0;
  const etiquetaDias = vencido
    ? Math.abs(ticket.diasRestantes ?? 0) === 1
      ? "día desde el vencimiento"
      : "días desde el vencimiento"
    : ticket.diasRestantes === 1
      ? "día hábil restante"
      : "días hábiles restantes";
  return (
    <Tarjeta className={`p-5 text-center ${className}`}>
      <p className="text-xs font-semibold uppercase tracking-[0.08em] text-ink-400">
        {vencido ? "Vencido hace" : "Vence en"}
      </p>
      <p
        className={`mt-1 text-5xl font-bold tracking-tight tabular-nums ${
          vencido ? "text-red-600" : "text-verde-700"
        }`}
      >
        {ticket.diasRestantes != null ? Math.abs(ticket.diasRestantes) : "—"}
      </p>
      <p className="mt-1 text-xs text-ink-500">
        {etiquetaDias}
      </p>
      <div className="mt-3 flex items-center justify-center gap-1.5 rounded-lg bg-ink-50 px-3 py-2 text-center text-xs leading-snug text-ink-500">
        {vencido ? (
          <IconoAlerta className="h-3.5 w-3.5 text-red-500" />
        ) : (
          <IconoCheckCircular className="h-3.5 w-3.5 text-verde-700" />
        )}
        {ticket.fechaVencimientoOriginal
          ? `Plazo original de ${formatearDias(ticket.plazoDias)} · nuevo vencimiento ${ticket.fechaVencimiento}`
          : `Plazo de ${formatearDias(ticket.plazoDias)} · ${ticket.fechaVencimiento}`}
      </div>
      {ticket.fechaVencimientoOriginal ? (
        <p className="mt-1.5 text-xs text-ink-400">
          Vencimiento original: {ticket.fechaVencimientoOriginal}
        </p>
      ) : null}
    </Tarjeta>
  );
}

export default async function TicketDetallePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const ticket = await obtenerTicket(id);
  if (!ticket) redirect("/tickets");
  const contrato = ticket.contratoDetalle;
  const ordenesCompra = contrato?.ordenesCompra ?? [];
  const vencido = ticket.diasRestantes != null && ticket.diasRestantes < 0;
  const usuario = await verificarSesion();
  const rol = rolInterfaz(usuario.rol);
  const esSupervisor = rol === "empresa";
  const puedeParticipar = ticket.puedeParticipar === true;
  const puedeGenerarEnlace = esAutorizado(usuario.cargo);

  return (
    <ProveedorActuaciones>
      <RegistrarVistaTicket codigo={ticket.codigo} />
      <Link
        href="/tickets"
        className="mb-4 inline-flex items-center gap-1.5 text-xs font-medium text-ink-500 transition-colors hover:text-ink-800"
      >
        <IconoVolver className="h-3.5 w-3.5" />
        Volver al listado
      </Link>

      <CabeceraPagina
        titulo={`Ticket ${ticket.codigo}`}
        descripcion="Detalle y bitácora de la observación"
      />

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <TarjetaVencimiento ticket={ticket} className="lg:hidden" />
        <div className="min-w-0 space-y-6">
          <div className="rounded-xl border-2 border-ink-200/90 bg-surface p-5 shadow-tarjeta">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded bg-ink-100 px-2 py-0.5 font-mono text-lg font-bold tracking-tight text-ink-900">
                  {ticket.codigo}
                </span>
                <EtiquetaEstado estado={ticket.estado} />
                <EtiquetaPrioridad prioridad={ticket.prioridad} />
              </div>
              {esSupervisor ? null : (
                <div className="flex flex-wrap items-center gap-2">
                  {ticket.puedeEditar ? (
                    <BotonEnlace
                      href={`/tickets/${encodeURIComponent(ticket.codigo)}/editar`}
                      variant="secondary"
                      size="sm"
                      icon={<IconoLapiz className="h-3.5 w-3.5" />}
                    >
                      Editar
                    </BotonEnlace>
                  ) : null}
                  {puedeGenerarEnlace ? (
                    <BotonEnlaceConsulta codigo={ticket.codigo} />
                  ) : null}
                  <AccionesTicket
                    codigo={ticket.codigo}
                    accionesPermitidas={ticket.accionesPermitidas ?? []}
                    puedeParticipar={puedeParticipar}
                    vencido={vencido}
                    diasMaximosPostergacion={
                      ticket.diasMaximosPostergacion ?? 1
                    }
                    fechaVencimiento={ticket.fechaVencimiento}
                  />
                </div>
              )}
            </div>
            <p className="mt-3 text-[15px] leading-relaxed text-ink-700 wrap-break-word">
              {ticket.descripcion}
            </p>
            <div className="mt-4 grid grid-cols-1 gap-x-8 border-t border-ink-100 pt-2 md:grid-cols-2">
              <dl className="divide-y divide-ink-100">
                {[
                  { label: "Número", value: `N° ${ticket.numero}` },
                  { label: "Empresa", value: ticket.empresa },
                  { label: "Área responsable", value: ticket.area },
                  {
                    label: "Supervisores",
                    value: ticket.supervisoresEmpresa?.length
                      ? ticket.supervisoresEmpresa
                          .map((s) => s.nombre)
                          .join(", ")
                      : "Sin supervisores activos",
                  },
                  { label: "Coordenadas", value: ticket.coordenadas },
                ].map((fila) => (
                  <div
                    key={fila.label}
                    className="flex items-baseline justify-between gap-4 py-2.5"
                  >
                    <dt className="text-xs font-semibold uppercase tracking-[0.06em] text-ink-400">
                      {fila.label}
                    </dt>
                    <dd className="min-w-0 text-right text-sm font-medium text-ink-800">
                      {fila.value}
                    </dd>
                  </div>
                ))}
              </dl>
              <dl className="divide-y divide-ink-100">
                {[
                  {
                    label: "Responsable municipal",
                    value: ticket.responsable ?? ticket.creador,
                  },
                  {
                    label: "Respondieron por la empresa",
                    value:
                      (ticket.respondidoPor ?? [])
                        .map((s) => s.nombre)
                        .join(", ") || "Sin respuestas de empresa",
                  },
                  { label: "Creado por", value: ticket.creador },
                  {
                    label: "Fecha de creación",
                    value: `${ticket.fechaCreacion} · ${ticket.horaCreacion}`,
                  },
                  {
                    label: "Plazo",
                    value: vencido
                      ? `${ticket.fechaVencimiento} · vencido hace ${formatearDias(Math.abs(ticket.diasRestantes ?? 0))}`
                      : `${ticket.fechaVencimiento} · ${formatearDiasHabiles(ticket.diasRestantes ?? 0)} por delante`,
                  },
                  ...(ticket.fechaVencimientoOriginal
                    ? [
                        {
                          label: "Vencimiento original",
                          value: ticket.fechaVencimientoOriginal,
                        },
                      ]
                    : []),
                ].map((fila) => (
                  <div
                    key={fila.label}
                    className="flex items-baseline justify-between gap-4 py-2.5"
                  >
                    <dt className="text-xs font-semibold uppercase tracking-[0.06em] text-ink-400">
                      {fila.label}
                    </dt>
                    <dd className="min-w-0 text-right text-sm font-medium text-ink-800">
                      {fila.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>

          {ticket.constanciaCierre ? (
            <Tarjeta className="border-verde-100 p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full border border-verde-100 bg-verde-50 text-verde">
                    <IconoCheckCircular className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-ink-900">
                      Constancia de cierre y conformidad
                    </p>
                    <p className="text-xs text-ink-400">
                      Conformidad otorgada por {ticket.constanciaCierre.quien} ·{" "}
                      {ticket.constanciaCierre.cuando}
                    </p>
                  </div>
                </div>
                <EtiquetaEstado estado="SUBSANADO_CONFORME" />
              </div>
              <p className="mt-3 rounded-lg bg-ink-50/70 px-3 py-2.5 text-sm italic leading-relaxed text-ink-600 wrap-break-word">
                “{ticket.constanciaCierre.comentario}”
              </p>
            </Tarjeta>
          ) : null}

          <Tarjeta>
            <TarjetaHeader
              title="Bitácora"
              description="Registro cronológico de la observación"
              action={
                esSupervisor ? null : (
                  <BotonEnlace
                    href={`/tickets/${ticket.codigo}/imprimir`}
                    variant="secondary"
                    size="sm"
                    icon={<IconoImprimir className="h-3.5 w-3.5" />}
                  >
                    Exportar PDF
                  </BotonEnlace>
                )
              }
            />
            <TarjetaBody>
              <BitacoraEnVivo
                codigo={ticket.codigo}
                eventosIniciales={ticket.actuaciones ?? []}
                rol={rol}
                estado={ticket.estado}
                nombre={usuario.nombre}
                puedeRegistrar={esSupervisor || puedeParticipar}
                accionesPermitidas={ticket.accionesPermitidas ?? []}
                puedeParticipar={puedeParticipar}
                vencido={vencido}
                diasMaximosPostergacion={ticket.diasMaximosPostergacion ?? 1}
                fechaVencimiento={ticket.fechaVencimiento}
              />
            </TarjetaBody>
          </Tarjeta>
        </div>

        <div className="space-y-6">
          <TarjetaVencimiento ticket={ticket} className="hidden lg:block" />

          {contrato ? (
            <Tarjeta>
              <TarjetaHeader
                title="Contrato asociado"
                action={
                  esSupervisor ? null : (
                    <Link
                      href={`/contratos/${encodeURIComponent(contrato.codigo)}`}
                      className="text-xs font-medium text-verde-700 transition-colors hover:text-verde-800"
                    >
                      Ver contrato
                    </Link>
                  )
                }
              />
              <TarjetaBody className="space-y-3">
                <div>
                  <p className="inline-block rounded bg-ink-100 px-1.5 py-0.5 font-mono text-xs font-bold text-verde-700">
                    {contrato.codigo}
                  </p>
                  <p className="mt-0.5 text-sm font-medium leading-snug text-ink-800">
                    {contrato.nombre}
                  </p>
                  <p className="mt-1 text-sm text-ink-500">
                    {contrato.empresa} · RUT {contrato.rutEmpresa}
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-2 rounded-lg border border-ink-100 bg-ink-50/50 p-3 text-xs">
                  <div>
                    <p className="font-semibold uppercase tracking-wide text-ink-400">
                      Inicio
                    </p>
                    <p className="mt-0.5 tabular-nums text-ink-700">
                      {contrato.fechaInicio}
                    </p>
                  </div>
                  <div>
                    <p className="font-semibold uppercase tracking-wide text-ink-400">
                      Término
                    </p>
                    <p className="mt-0.5 tabular-nums text-ink-700">
                      {contrato.fechaTermino}
                    </p>
                  </div>
                </div>
                <div>
                  <p className="mb-1.5 text-xs font-semibold uppercase tracking-[0.08em] text-ink-400">
                    Órdenes de compra asociadas
                  </p>
                  <ul className="divide-y divide-ink-100 rounded-lg border-2 border-ink-200/80">
                    {ordenesCompra.map((oc) => (
                      <li
                        key={oc.codigo}
                        className="flex items-center justify-between px-3 py-2 text-sm"
                      >
                        <span className="font-mono text-ink-500">{oc.codigo}</span>
                        <span className="font-medium tabular-nums text-ink-800">
                          {formatearMonto(oc.monto)}
                        </span>
                      </li>
                    ))}
                    {ordenesCompra.length === 0 ? (
                      <li className="px-3 py-2 text-sm text-ink-400">
                        Sin órdenes de compra registradas.
                      </li>
                    ) : null}
                  </ul>
                </div>
              </TarjetaBody>
            </Tarjeta>
          ) : (
            <Tarjeta>
              <TarjetaHeader title="Contrato asociado" />
              <TarjetaBody>
                <p className="font-mono text-sm text-ink-600">
                  {ticket.contrato}
                </p>
                <p className="mt-1 text-sm text-ink-400">
                  No se pudieron cargar los antecedentes del contrato.
                </p>
              </TarjetaBody>
            </Tarjeta>
          )}

          <Tarjeta>
            <TarjetaHeader
              title="Fotografías iniciales"
              description="Registradas al crear el ticket"
            />
            <TarjetaBody>
              {ticket.fotos && ticket.fotos.length > 0 ? (
                <GaleriaFotos fotos={ticket.fotos} />
              ) : (
                <div className="flex flex-col items-center justify-center gap-1.5 rounded-lg border-2 border-dashed border-ink-200 bg-ink-50/40 px-4 py-6 text-center">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-ink-100 text-ink-400">
                    <IconoCamara className="h-4 w-4" />
                  </span>
                  <p className="text-sm font-medium text-ink-500">
                    Sin fotografías registradas
                  </p>
                  <p className="text-xs text-ink-400">
                    Este ticket no tiene evidencia fotográfica adjunta.
                  </p>
                </div>
              )}
            </TarjetaBody>
          </Tarjeta>

          {ticket.adjuntos?.length ? (
            <Tarjeta>
              <TarjetaHeader
                title="Antecedentes"
                description="Documentos adjuntos al ticket"
              />
              <TarjetaBody>
                <ListaAdjuntos adjuntos={ticket.adjuntos} />
              </TarjetaBody>
            </Tarjeta>
          ) : null}

          <Tarjeta>
            <TarjetaHeader title="Ubicación" />
            <TarjetaBody className="space-y-2">
              <p className="text-sm font-medium text-ink-800">
                {ticket.direccion}
              </p>
              <p className="text-sm text-ink-500">
                {[ticket.sector, ticket.referencia].filter(Boolean).join(" · ") ||
                  "—"}
              </p>
              <MapaReferencial coords={ticket.coordenadas} />
            </TarjetaBody>
          </Tarjeta>
        </div>
      </div>
    </ProveedorActuaciones>
  );
}
