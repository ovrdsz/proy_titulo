import Link from "next/link";
import { ProrrogaContrato } from "@/components/contratos/prorroga-contrato";
import { verificarSesion } from "@/lib/sesion";
import { EtiquetaEstado } from "@/components/badges/etiqueta-estado";
import { EtiquetaPrioridad } from "@/components/badges/etiqueta-prioridad";
import { IconoFlechaDerecha, IconoMas } from "@/components/iconos";
import { Chip } from "@/components/ui/chip";
import { Tarjeta, TarjetaBody, TarjetaHeader } from "@/components/ui/tarjeta";
import { BotonEnlace } from "@/components/ui/boton-enlace";
import {
  Tabla,
  TablaCuerpo,
  TablaCelda,
  TablaEncabezado,
  TablaCabecera,
  TablaFila,
} from "@/components/ui/tabla";
import { formatearMonto } from "@/lib/contratos";
import { listarContratos, obtenerContrato } from "@/lib/contratos-servidor";
import { listarTickets } from "@/lib/tickets-servidor";

export default async function ContratosPage({
  searchParams,
}: {
  searchParams: Promise<{ contrato?: string }>;
}) {
  const { contrato: contratoParam } = await searchParams;
  const usuario = await verificarSesion();
  const esSupervisor = usuario.rol === "EMPRESA";
  const contratos = await listarContratos();
  const resumen =
    contratos.find((c) => c.codigo === contratoParam) ?? contratos[0];
  const contratoSeleccionado = resumen
    ? ((await obtenerContrato(resumen.codigo)) ?? resumen)
    : undefined;

  const ticketsDelContrato = contratoSeleccionado
    ? await obtenerTicketsDelContrato(contratoSeleccionado.codigo)
    : { tickets: [], total: 0, pagina: 1, totalPaginas: 1 };

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-[13px] text-ink-500">
          Catastro de contratos fiscalizados por la municipalidad.
        </p>
        {!esSupervisor ? <BotonEnlace icon={<IconoMas className="h-4 w-4" />} href="/contratos/nuevo">
          Nuevo contrato
        </BotonEnlace> : null}
      </div>

      {!contratoSeleccionado ? (
        <Tarjeta className="p-6">
          <p className="text-[13px] font-semibold text-ink-900">
            No hay contratos registrados
          </p>
          <p className="mt-1 text-[12px] text-ink-500">
            Crea el primer contrato para asociarlo a las empresas fiscalizadas.
          </p>
        </Tarjeta>
      ) : (
        <>
          <Tarjeta className="tabla-admin overflow-hidden">
            <TarjetaHeader
              title="Catastro de contratos"
              description={`${contratos.length} contratos registrados en fiscalización`}
            />
            <TarjetaBody className="p-0">
              <Tabla>
                <TablaCabecera>
                  <TablaFila>
                    <TablaEncabezado>Código</TablaEncabezado>
                    <TablaEncabezado>Estado</TablaEncabezado>
                    <TablaEncabezado>Nombre del contrato</TablaEncabezado>
                    <TablaEncabezado>Empresa</TablaEncabezado>
                    <TablaEncabezado>Supervisor</TablaEncabezado>
                    <TablaEncabezado>Inicio</TablaEncabezado>
                    <TablaEncabezado>Término</TablaEncabezado>
                    <TablaEncabezado>Plazo referencial</TablaEncabezado>
                    <TablaEncabezado className="w-8" />
                  </TablaFila>
                </TablaCabecera>
                <TablaCuerpo>
                  {contratos.map((c) => (
                    <TablaFila
                      key={c.codigo}
                      className={
                        c.codigo === contratoSeleccionado.codigo
                          ? "bg-verde-50/60"
                          : ""
                      }
                    >
                      <TablaCelda>
                        <Link
                          href={`/contratos?contrato=${c.codigo}`}
                          className="font-mono text-[12px] font-medium text-verde-700 transition-colors hover:text-verde-800 hover:underline"
                        >
                          {c.codigo}
                        </Link>
                      </TablaCelda>
                      <TablaCelda dataLabel="Estado">
                        <Chip
                          className={
                            c.vigente
                              ? "border-verde-200 bg-verde-50 text-verde-700 font-semibold"
                              : "border-ink-200 bg-ink-50 text-ink-500 font-medium"
                          }
                        >
                          {c.vigente ? "Vigente" : c.pendiente ? "Pendiente de inicio" : "Terminado"}
                        </Chip>
                      </TablaCelda>
                      <TablaCelda
                        dataLabel="Nombre del contrato"
                        title={c.nombre}
                        className="max-w-72 whitespace-normal text-[13px] font-medium text-ink-800"
                      >
                        {c.nombre}
                      </TablaCelda>
                      <TablaCelda
                        dataLabel="Empresa"
                        title={`${c.empresa} (${c.rutEmpresa})`}
                        className="max-w-56 truncate text-[13px]"
                      >
                        <div>
                          <p className="font-medium text-ink-800">{c.empresa}</p>
                          <p className="text-[11px] text-ink-400 font-mono">{c.rutEmpresa}</p>
                        </div>
                      </TablaCelda>
                      <TablaCelda
                        dataLabel="Supervisor"
                        className="text-[13px] text-ink-700"
                      >
                        {c.supervisorNombre ? (
                          <div>
                            <p className="font-medium">{c.supervisorNombre}</p>
                            {c.supervisorRut ? (
                              <p className="text-[11px] text-ink-400 font-mono">{c.supervisorRut}</p>
                            ) : null}
                          </div>
                        ) : (
                          <span className="text-ink-400 italic text-[12px]">Sin asignar</span>
                        )}
                      </TablaCelda>
                      <TablaCelda
                        dataLabel="Fecha de inicio"
                        className="text-[13px] tabular-nums text-ink-500"
                      >
                        {c.fechaInicio}
                      </TablaCelda>
                      <TablaCelda
                        dataLabel="Fecha de término"
                        className="text-[13px] tabular-nums text-ink-500"
                      >
                        {c.fechaTermino}
                      </TablaCelda>
                      <TablaCelda dataLabel="Plazo referencial" title="El vencimiento de cada ticket se calcula desde su prioridad.">
                        <Chip className="border-ink-200 bg-ink-50 text-ink-600">
                          {c.diaRespuestaTicket}{" "}
                          {c.diaRespuestaTicket === 1 ? "día hábil" : "días hábiles"}
                        </Chip>
                      </TablaCelda>
                      <TablaCelda>
                        <IconoFlechaDerecha className="h-4 w-4 text-ink-300" />
                      </TablaCelda>
                    </TablaFila>
                  ))}
                </TablaCuerpo>
              </Tabla>
            </TarjetaBody>
          </Tarjeta>

          {!esSupervisor && contratoSeleccionado.fechaTerminoISO ? (
            <ProrrogaContrato key={contratoSeleccionado.codigo} codigo={contratoSeleccionado.codigo} fechaActual={contratoSeleccionado.fechaTerminoISO} />
          ) : null}

          <Tarjeta className="mt-4 overflow-hidden">
            <TarjetaHeader
              title={`Órdenes de compra · ${contratoSeleccionado.nombre}`}
              description={`${contratoSeleccionado.codigo} · ${contratoSeleccionado.empresa} · Supervisor: ${contratoSeleccionado.supervisorNombre ?? "Sin asignar"}`}
              action={
                <div className="flex items-center gap-2">
                  <Chip
                    className={
                      contratoSeleccionado.vigente
                        ? "border-verde-200 bg-verde-50 text-verde-700 font-semibold"
                        : "border-ink-200 bg-ink-50 text-ink-500 font-medium"
                    }
                  >
                    {contratoSeleccionado.vigente ? "Vigente" : contratoSeleccionado.pendiente ? "Pendiente de inicio" : "Terminado"}
                  </Chip>
                  <Chip className="border-ink-200 bg-ink-50 text-ink-600">
                    {contratoSeleccionado.ordenesCompra.length}{" "}
                    {contratoSeleccionado.ordenesCompra.length === 1
                      ? "orden"
                      : "órdenes"}
                  </Chip>
                  {!esSupervisor ? <BotonEnlace
                    variant="secondary"
                    size="sm"
                    icon={<IconoMas className="h-3.5 w-3.5" />}
                    href={`/contratos/ordenes/nuevo?contrato=${contratoSeleccionado.codigo}`}
                  >
                    Nueva orden
                  </BotonEnlace> : null}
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
                  {contratoSeleccionado.ordenesCompra.map((oc) => (
                    <TablaFila key={oc.codigo}>
                      <TablaCelda>
                        <span className="font-mono text-[12px] font-medium text-ink-700">
                          {oc.codigo}
                        </span>
                      </TablaCelda>
                      <TablaCelda className="font-medium tabular-nums text-ink-900">
                        {formatearMonto(oc.monto)}
                      </TablaCelda>
                      <TablaCelda className="text-[13px] tabular-nums text-ink-500">
                        {oc.fecha}
                      </TablaCelda>
                    </TablaFila>
                  ))}
                  {contratoSeleccionado.ordenesCompra.length === 0 ? (
                    <TablaFila>
                      <TablaCelda
                        colSpan={3}
                        className="py-6 text-center text-[12px] text-ink-400"
                      >
                        Este contrato aún no tiene órdenes de compra.
                      </TablaCelda>
                    </TablaFila>
                  ) : null}
                </TablaCuerpo>
              </Tabla>
            </TarjetaBody>
          </Tarjeta>

          <Tarjeta className="mt-4 overflow-hidden">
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
                          className="font-mono text-[12px] font-medium text-verde-700 transition-colors hover:text-verde-800 hover:underline"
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
                      <TablaCelda className="text-[13px] tabular-nums text-ink-500">
                        {ticket.fechaCreacion}
                      </TablaCelda>
                    </TablaFila>
                  ))}
                  {ticketsDelContrato.tickets.length === 0 ? (
                    <TablaFila>
                      <TablaCelda
                        colSpan={4}
                        className="py-6 text-center text-[12px] text-ink-400"
                      >
                        Este contrato aún no tiene tickets de fiscalización.
                      </TablaCelda>
                    </TablaFila>
                  ) : null}
                </TablaCuerpo>
              </Tabla>
            </TarjetaBody>
          </Tarjeta>
        </>
      )}
    </>
  );
}

async function obtenerTicketsDelContrato(codigo: string) {
  return listarTickets({ contrato: codigo, page_size: 5 });
}
