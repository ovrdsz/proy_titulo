import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { EtiquetaVigencia } from "@/components/contratos/etiqueta-vigencia";
import { EditarDatosContrato } from "@/components/contratos/editar-datos-contrato";
import { ProrrogaContrato } from "@/components/contratos/prorroga-contrato";
import { EquipoSupervisores } from "@/components/equipo-supervisores";
import { EtiquetaEstado } from "@/components/badges/etiqueta-estado";
import { EtiquetaPrioridad } from "@/components/badges/etiqueta-prioridad";
import { IconoMas, IconoVolver } from "@/components/iconos";
import { BotonEnlace } from "@/components/ui/boton-enlace";
import { CabeceraPagina } from "@/components/ui/cabecera-pagina";
import { Chip } from "@/components/ui/chip";
import { Tarjeta, TarjetaBody, TarjetaHeader } from "@/components/ui/tarjeta";
import {
  Tabla,
  TablaCuerpo,
  TablaCelda,
  TablaEncabezado,
  TablaCabecera,
  TablaFila,
} from "@/components/ui/tabla";
import {
  SECCIONES_CONTRATO,
  formatearMonto,
  normalizarSeccionContrato,
  type SeccionContrato,
} from "@/lib/contratos";
import { obtenerContrato } from "@/lib/contratos-servidor";
import { puedeModificarContratos } from "@/lib/permisos";
import { verificarSesion } from "@/lib/sesion";
import { listarTickets } from "@/lib/tickets-servidor";

const ETIQUETAS: Record<SeccionContrato, string> = {
  resumen: "Resumen",
  ordenes: "Órdenes de compra",
  supervisores: "Supervisores",
  tickets: "Tickets",
};

function DatoMeta({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-[0.08em] text-ink-400">
        {label}
      </p>
      <div className="mt-0.5 text-sm font-bold text-ink-800">{value}</div>
    </div>
  );
}

export default async function ContratoDetallePage({
  params,
  searchParams,
}: {
  params: Promise<{ codigo: string }>;
  searchParams: Promise<{ seccion?: string | string[] }>;
}) {
  const { codigo } = await params;
  const { seccion: seccionParam } = await searchParams;
  const seccion = normalizarSeccionContrato(seccionParam);

  const usuario = await verificarSesion();
  if (usuario.rol === "EMPRESA") redirect("/tickets");
  const puedeEditar = puedeModificarContratos(usuario);
  const contrato = await obtenerContrato(codigo);
  if (!contrato) redirect("/contratos");

  const ticketsDelContrato = await listarTickets({
    contrato: contrato.codigo,
    page_size: 5,
  });
  const base = `/contratos/${encodeURIComponent(contrato.codigo)}`;
  const rutaSeccion = (clave: SeccionContrato) =>
    clave === "resumen" ? base : `${base}?seccion=${clave}`;
  const conteos: Partial<Record<SeccionContrato, number>> = {
    ordenes: contrato.ordenesCompra.length,
    supervisores: contrato.supervisoresEmpresa?.length ?? 0,
    tickets: ticketsDelContrato.total,
  };

  return (
    <>
      <Link
        href="/contratos"
        className="mb-4 inline-flex items-center gap-1.5 text-xs font-medium text-ink-500 transition-colors hover:text-ink-800"
      >
        <IconoVolver className="h-3.5 w-3.5" />
        Volver al listado
      </Link>

      <CabeceraPagina
        titulo={`Contrato ${contrato.codigo}`}
        descripcion="Antecedentes y gestión del contrato"
      />

      <Tarjeta className="p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded bg-ink-100 px-1.5 py-0.5 font-mono text-xs font-bold text-verde-700">
                {contrato.codigo}
              </span>
              <EtiquetaVigencia contrato={contrato} />
            </div>
            <h2 className="mt-1 text-lg font-bold tracking-tight text-ink-900">
              {contrato.nombre}
            </h2>
            <p className="mt-1 text-sm text-ink-500">
              {contrato.empresa} · RUT {contrato.rutEmpresa}
            </p>
          </div>
          {puedeEditar ? (
            <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
              <EditarDatosContrato
                codigo={contrato.codigo}
                idLicitacion={contrato.idLicitacion}
                montoActual={contrato.montoActual}
              />
              {contrato.fechaTerminoISO ? (
                <ProrrogaContrato
                  codigo={contrato.codigo}
                  fechaActual={contrato.fechaTerminoISO}
                />
              ) : null}
            </div>
          ) : null}
        </div>
      </Tarjeta>

      <Tarjeta className="mt-4 overflow-hidden">
        <nav
          aria-label="Secciones del contrato"
          className="flex flex-wrap border-b border-ink-100 sm:flex-nowrap sm:overflow-x-auto"
        >
          {SECCIONES_CONTRATO.map((clave) => {
            const activa = seccion === clave;
            return (
              <Link
                key={clave}
                href={rutaSeccion(clave)}
                aria-current={activa ? "page" : undefined}
                className={`shrink-0 border-b-2 px-4 py-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-verde-600 ${
                  activa
                    ? "border-verde-600 text-verde-700"
                    : "border-transparent text-ink-500 hover:border-ink-200 hover:text-ink-800"
                }`}
              >
                {ETIQUETAS[clave]}
                {conteos[clave] !== undefined ? (
                  <span className="ml-1.5 rounded-full bg-ink-50 px-1.5 py-0.5 text-xs tabular-nums text-ink-500">
                    {conteos[clave]}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </nav>
      </Tarjeta>

      <section className="mt-4" aria-label={ETIQUETAS[seccion]}>
        {seccion === "resumen" ? (
          <Tarjeta>
            <TarjetaHeader
              title="Resumen del contrato"
              description="Antecedentes generales y plazo referencial"
            />
            <TarjetaBody>
              <div className="grid gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
                <DatoMeta
                  label="Código"
                  value={
                    <span className="font-mono text-sm">{contrato.codigo}</span>
                  }
                />
                <DatoMeta
                  label="ID de licitación"
                  value={contrato.idLicitacion || "—"}
                />
                <DatoMeta label="Empresa" value={contrato.empresa} />
                <DatoMeta label="RUT de la empresa" value={contrato.rutEmpresa} />
                <DatoMeta
                  label="Monto actualizado"
                  value={
                    contrato.montoActual === null
                      ? "Sin monto registrado"
                      : formatearMonto(contrato.montoActual)
                  }
                />
                <DatoMeta label="Fecha de inicio" value={contrato.fechaInicio} />
                <DatoMeta label="Fecha de término" value={contrato.fechaTermino} />
                <DatoMeta
                  label="Plazo referencial de respuesta"
                  value={`${contrato.diaRespuestaTicket} ${
                    contrato.diaRespuestaTicket === 1 ? "día hábil" : "días hábiles"
                  }`}
                />
              </div>
              {contrato.historialMontos.length > 0 ? (
                <div className="mt-6">
                  <h3 className="text-sm font-bold text-ink-900">
                    Historial del monto
                  </h3>
                  <div className="mt-2 overflow-x-auto">
                    <Tabla>
                      <TablaCabecera>
                        <TablaFila>
                          <TablaEncabezado>Fecha</TablaEncabezado>
                          <TablaEncabezado>Monto anterior</TablaEncabezado>
                          <TablaEncabezado>Monto nuevo</TablaEncabezado>
                          <TablaEncabezado>Motivo</TablaEncabezado>
                          <TablaEncabezado>Usuario</TablaEncabezado>
                        </TablaFila>
                      </TablaCabecera>
                      <TablaCuerpo>
                        {contrato.historialMontos.map((cambio, indice) => (
                          <TablaFila key={`${cambio.fecha}-${indice}`}>
                            <TablaCelda className="text-sm tabular-nums text-ink-500">
                              {cambio.fecha}
                            </TablaCelda>
                            <TablaCelda className="text-sm tabular-nums text-ink-500">
                              {cambio.montoAnterior === null
                                ? "Sin monto"
                                : formatearMonto(cambio.montoAnterior)}
                            </TablaCelda>
                            <TablaCelda className="text-sm font-medium tabular-nums text-ink-900">
                              {formatearMonto(cambio.montoNuevo)}
                            </TablaCelda>
                            <TablaCelda className="text-sm text-ink-600">
                              {cambio.motivo || "—"}
                            </TablaCelda>
                            <TablaCelda className="text-sm text-ink-500">
                              {cambio.usuario}
                            </TablaCelda>
                          </TablaFila>
                        ))}
                      </TablaCuerpo>
                    </Tabla>
                  </div>
                </div>
              ) : null}
              <p className="mt-4 rounded-lg border border-ink-100 bg-ink-50/70 px-3 py-2.5 text-sm text-ink-500">
                El vencimiento de cada ticket se calcula desde su prioridad.
              </p>
            </TarjetaBody>
          </Tarjeta>
        ) : null}

        {seccion === "ordenes" ? (
          <Tarjeta className="overflow-hidden">
            <TarjetaHeader
              title="Órdenes de compra"
              description={`${contrato.codigo} · ${contrato.empresa}`}
              action={
                <div className="flex items-center gap-2">
                  <Chip className="border-ink-200 bg-ink-50 text-ink-600">
                    {contrato.ordenesCompra.length}{" "}
                    {contrato.ordenesCompra.length === 1 ? "orden" : "órdenes"}
                  </Chip>
                  {puedeEditar ? (
                    <BotonEnlace
                      variant="secondary"
                      size="sm"
                      icon={<IconoMas className="h-3.5 w-3.5" />}
                      href={`/contratos/ordenes/nuevo?contrato=${encodeURIComponent(contrato.codigo)}`}
                    >
                      Nueva orden
                    </BotonEnlace>
                  ) : null}
                </div>
              }
            />
            <TarjetaBody className="p-0">
              <Tabla>
                <TablaCabecera>
                  <TablaFila>
                    <TablaEncabezado>Código de la orden de compra</TablaEncabezado>
                    <TablaEncabezado>Monto</TablaEncabezado>
                    <TablaEncabezado>Fecha de la orden de compra</TablaEncabezado>
                  </TablaFila>
                </TablaCabecera>
                <TablaCuerpo>
                  {contrato.ordenesCompra.map((oc) => (
                    <TablaFila key={oc.codigo}>
                      <TablaCelda>
                        <span className="rounded bg-ink-100 px-1.5 py-0.5 font-mono text-xs font-bold text-ink-700">
                          {oc.codigo}
                        </span>
                      </TablaCelda>
                      <TablaCelda className="font-medium tabular-nums text-ink-900">
                        {formatearMonto(oc.monto)}
                      </TablaCelda>
                      <TablaCelda className="text-sm tabular-nums text-ink-500">
                        {oc.fecha}
                      </TablaCelda>
                    </TablaFila>
                  ))}
                  {contrato.ordenesCompra.length === 0 ? (
                    <TablaFila>
                      <TablaCelda
                        colSpan={3}
                        className="py-6 text-center text-sm text-ink-400"
                      >
                        Este contrato aún no tiene órdenes de compra.
                      </TablaCelda>
                    </TablaFila>
                  ) : null}
                </TablaCuerpo>
              </Tabla>
            </TarjetaBody>
          </Tarjeta>
        ) : null}

        {seccion === "supervisores" ? (
          <Tarjeta>
            <TarjetaHeader
              title="Equipo de supervisión"
              description={`${contrato.supervisoresEmpresa?.length ?? 0} supervisores activos de la empresa`}
            />
            <TarjetaBody>
              <EquipoSupervisores supervisores={contrato.supervisoresEmpresa ?? []} />
            </TarjetaBody>
          </Tarjeta>
        ) : null}

        {seccion === "tickets" ? (
          <Tarjeta className="overflow-hidden">
            <TarjetaHeader
              title="Tickets del contrato"
              description={`${ticketsDelContrato.total} tickets asociados`}
            />
            <TarjetaBody className="p-0">
              <Tabla>
                <TablaCabecera>
                  <TablaFila>
                    <TablaEncabezado>Código</TablaEncabezado>
                    <TablaEncabezado>Estado</TablaEncabezado>
                    <TablaEncabezado>Prioridad</TablaEncabezado>
                    <TablaEncabezado>Fecha de creación</TablaEncabezado>
                  </TablaFila>
                </TablaCabecera>
                <TablaCuerpo>
                  {ticketsDelContrato.tickets.map((ticket) => (
                    <TablaFila key={ticket.codigo}>
                      <TablaCelda>
                        <Link
                          href={`/tickets/${ticket.codigo}`}
                          className="rounded bg-ink-100 px-1.5 py-0.5 font-mono text-xs font-bold text-verde-700 transition-colors hover:text-verde-800 hover:underline"
                        >
                          {ticket.codigo}
                        </Link>
                      </TablaCelda>
                      <TablaCelda>
                        <EtiquetaEstado estado={ticket.estado} />
                      </TablaCelda>
                      <TablaCelda>
                        <EtiquetaPrioridad prioridad={ticket.prioridad} />
                      </TablaCelda>
                      <TablaCelda className="text-sm tabular-nums text-ink-500">
                        {ticket.fechaCreacion}
                      </TablaCelda>
                    </TablaFila>
                  ))}
                  {ticketsDelContrato.tickets.length === 0 ? (
                    <TablaFila>
                      <TablaCelda
                        colSpan={4}
                        className="py-6 text-center text-sm text-ink-400"
                      >
                        Este contrato aún no tiene tickets de fiscalización.
                      </TablaCelda>
                    </TablaFila>
                  ) : null}
                </TablaCuerpo>
              </Tabla>
            </TarjetaBody>
          </Tarjeta>
        ) : null}
      </section>
    </>
  );
}
