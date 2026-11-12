import Link from "next/link";
import {
  IconoFlechaIzquierda,
  IconoFlechaDerecha,
  IconoMas,
  IconoBuscar,
  IconoCerrar,
} from "@/components/iconos";
import { FiltrosDesplegables } from "@/components/filtros-desplegables";
import { EtiquetaPrioridad } from "@/components/badges/etiqueta-prioridad";
import { EtiquetaEstado } from "@/components/badges/etiqueta-estado";
import { Boton } from "@/components/ui/boton";
import { BotonEnlace } from "@/components/ui/boton-enlace";
import { Tarjeta } from "@/components/ui/tarjeta";
import { Campo, CampoTexto } from "@/components/ui/campo";
import { Selector } from "@/components/ui/selector";
import {
  Tabla,
  TablaCuerpo,
  TablaCelda,
  TablaEncabezado,
  TablaCabecera,
  TablaFila,
} from "@/components/ui/tabla";
import { ChipVencimiento } from "@/components/badges/chip-vencimiento";
import { SelectorTamanoPagina } from "@/components/selector-tamano-pagina";
import {
  CREADORES,
  ESTADO_LABEL,
  ESTADOS,
} from "@/lib/datos";
import {
  listarAreas,
  listarPrioridades,
  listarSupervisoresRespuesta,
} from "@/lib/admin-servidor";
import { etiquetaEmpresa } from "@/lib/contratos";
import { listarEmpresas } from "@/lib/contratos-servidor";
import { MAX_CODIGO_TICKET } from "@/lib/limites";
import { getRol } from "@/lib/sesion";
import { listarTickets } from "@/lib/tickets-servidor";
import {
  construirQueryTickets,
  normalizarTamanoPagina,
  type FiltrosTickets,
} from "@/lib/tickets";

const CAMPOS_FILTRO = [
  "codigo",
  "empresa",
  "contrato",
  "area",
  "supervisor",
  "creador",
  "estado",
  "prioridad",
  "fecha_desde",
  "fecha_hasta",
  "vencimiento_desde",
  "vencimiento_hasta",
  "cierre_desde",
  "cierre_hasta",
] as const satisfies readonly (keyof FiltrosTickets)[];

export default async function TicketsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const valor = (clave: string) => {
    const dato = params[clave];
    return typeof dato === "string" ? dato : "";
  };

  const rol = await getRol();
  const esSupervisor = rol === "empresa";
  const tamanoPagina = normalizarTamanoPagina(valor("page_size"));

  const filtros: FiltrosTickets = {
    codigo: valor("codigo"),
    empresa: valor("empresa"),
    contrato: valor("contrato"),
    area: valor("area"),
    supervisor: valor("supervisor"),
    creador: valor("creador"),
    estado: valor("estado"),
    prioridad: valor("prioridad"),
    fecha_desde: valor("fecha_desde"),
    fecha_hasta: valor("fecha_hasta"),
    vencimiento_desde: valor("vencimiento_desde"),
    vencimiento_hasta: valor("vencimiento_hasta"),
    cierre_desde: valor("cierre_desde"),
    cierre_hasta: valor("cierre_hasta"),
    page: valor("page") || undefined,
    page_size: tamanoPagina,
  };

  const pagina = await listarTickets(filtros);
  const [areas, empresas, supervisores, prioridades] = await Promise.all([
    listarAreas(),
    listarEmpresas(),
    listarSupervisoresRespuesta(),
    listarPrioridades(),
  ]);
  const filtrosActivos = CAMPOS_FILTRO.filter((clave) =>
    Boolean(filtros[clave]),
  ).length;
  const queryBase = construirQueryTickets({
    ...filtros,
    page: undefined,
    page_size: undefined,
  });
  const hrefPagina = (numero: number) =>
    `/tickets${construirQueryTickets({
      ...filtros,
      page: numero,
      page_size: tamanoPagina,
    })}`;

  const primeraPagina = Math.max(1, pagina.pagina - 2);
  const ultimaPagina = Math.min(pagina.totalPaginas, primeraPagina + 4);
  const numerosPagina = Array.from(
    { length: ultimaPagina - primeraPagina + 1 },
    (_, i) => primeraPagina + i,
  );

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-[13px] text-ink-500">
          {esSupervisor
            ? "Observaciones de fiscalización asignadas a su empresa."
            : "Gestión de observaciones de fiscalización en terreno."}
        </p>
        {esSupervisor ? null : (
          <BotonEnlace icon={<IconoMas className="h-4 w-4" />} href="/tickets/nuevo">
            Nuevo ticket
          </BotonEnlace>
        )}
      </div>

      <Tarjeta className="mb-4 overflow-hidden">
        <FiltrosDesplegables
          key={queryBase}
          activos={filtrosActivos}
          abiertoInicial={filtrosActivos > 0}
          resumen={
            <>
              Mostrando{" "}
              <span className="font-medium text-ink-700">
                {pagina.tickets.length}
              </span>{" "}
              de{" "}
              <span className="font-medium text-ink-700">{pagina.total}</span>{" "}
              resultados
            </>
          }
        >
          <form method="get" action="/tickets">
            <input type="hidden" name="page_size" value={tamanoPagina} />
            <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <Campo label="Código o número">
                <CampoTexto
                  name="codigo"
                  defaultValue={filtros.codigo}
                  placeholder="FIS-2026-…"
                  maxLength={MAX_CODIGO_TICKET}
                />
              </Campo>
              <Selector name="empresa" defaultValue={filtros.empresa}>
                <option value="">Empresa: todas</option>
                {empresas.map((e) => (
                  <option key={e.rut} value={e.rut}>
                    {etiquetaEmpresa(e, empresas)}
                  </option>
                ))}
              </Selector>
              <Selector name="area" defaultValue={filtros.area}>
                <option value="">Área: todas</option>
                {areas
                  .filter((a) => a.activa)
                  .map((a) => (
                    <option key={a.nombre} value={a.nombre}>
                      {a.nombre}
                    </option>
                  ))}
              </Selector>
              <Selector name="supervisor" defaultValue={filtros.supervisor}>
                <option value="">Supervisor que respondió: todos</option>
                {supervisores.map((s) => (
                  <option key={s.id} value={String(s.id)}>
                    {s.nombre}{s.rut ? ` · ${s.rut}` : ""}
                  </option>
                ))}
              </Selector>
              {esSupervisor ? null : (
                <Selector name="creador" defaultValue={filtros.creador}>
                  <option value="">Creador: todos</option>
                  {CREADORES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </Selector>
              )}
              <Selector name="estado" defaultValue={filtros.estado}>
                <option value="">Estado: todos</option>
                {ESTADOS.map((e) => (
                  <option key={e} value={e}>
                    {ESTADO_LABEL[e]}
                  </option>
                ))}
              </Selector>
              <Selector name="prioridad" defaultValue={filtros.prioridad}>
                <option value="">Prioridad: todas</option>
                {prioridades
                  .filter((p) => p.activa)
                  .map((p) => (
                    <option key={p.codigo} value={p.codigo}>
                      {p.nombre}
                    </option>
                  ))}
              </Selector>
              <Campo label="Fecha de creación desde">
                <CampoTexto
                  type="date"
                  name="fecha_desde"
                  defaultValue={filtros.fecha_desde}
                />
              </Campo>
              <Campo label="Fecha de creación hasta">
                <CampoTexto
                  type="date"
                  name="fecha_hasta"
                  defaultValue={filtros.fecha_hasta}
                />
              </Campo>
              <Campo label="Fecha de vencimiento desde">
                <CampoTexto
                  type="date"
                  name="vencimiento_desde"
                  defaultValue={filtros.vencimiento_desde}
                />
              </Campo>
              <Campo label="Fecha de vencimiento hasta">
                <CampoTexto
                  type="date"
                  name="vencimiento_hasta"
                  defaultValue={filtros.vencimiento_hasta}
                />
              </Campo>
              <Campo label="Fecha de cierre desde">
                <CampoTexto
                  type="date"
                  name="cierre_desde"
                  defaultValue={filtros.cierre_desde}
                />
              </Campo>
              <Campo label="Fecha de cierre hasta">
                <CampoTexto
                  type="date"
                  name="cierre_hasta"
                  defaultValue={filtros.cierre_hasta}
                />
              </Campo>
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-ink-100 pt-4">
              <BotonEnlace
                href="/tickets"
                variant="secondary"
                icon={<IconoCerrar className="h-3.5 w-3.5" />}
              >
                Limpiar
              </BotonEnlace>
              <Boton type="submit" icon={<IconoBuscar className="h-4 w-4" />}>
                Buscar
              </Boton>
            </div>
          </form>
        </FiltrosDesplegables>
      </Tarjeta>

      <Tarjeta className="tabla-admin overflow-hidden">
        <Tabla>
          <TablaCabecera>
            <TablaFila>
              <TablaEncabezado>Código</TablaEncabezado>
              <TablaEncabezado>Empresa</TablaEncabezado>
              <TablaEncabezado>Área</TablaEncabezado>
              <TablaEncabezado>Estado</TablaEncabezado>
              <TablaEncabezado>Prioridad</TablaEncabezado>
              <TablaEncabezado>Creado</TablaEncabezado>
              <TablaEncabezado>Vencimiento</TablaEncabezado>
              <TablaEncabezado className="w-8">
                <span className="sr-only">Acciones</span>
              </TablaEncabezado>
            </TablaFila>
          </TablaCabecera>
          <TablaCuerpo>
            {pagina.tickets.length === 0 ? (
              <TablaFila>
                <TablaCelda
                  colSpan={8}
                  className="py-8 text-center text-[13px] text-ink-400"
                >
                  No se encontraron tickets con los filtros aplicados.
                </TablaCelda>
              </TablaFila>
            ) : (
              pagina.tickets.map((t) => (
                <TablaFila key={t.codigo}>
                  <TablaCelda>
                    <Link
                      href={`/tickets/${t.codigo}`}
                      className="font-mono text-[12px] font-medium text-verde-700 transition-colors hover:text-verde-800 hover:underline"
                    >
                      {t.codigo}
                    </Link>
                  </TablaCelda>
                  <TablaCelda
                    dataLabel="Empresa"
                    title={t.empresa}
                    className="max-w-52 truncate text-[13px]"
                  >
                    {t.empresa}
                  </TablaCelda>
                  <TablaCelda
                    dataLabel="Área"
                    className="text-[13px] text-ink-500"
                  >
                    {t.area}
                  </TablaCelda>
                  <TablaCelda dataLabel="Estado">
                    <EtiquetaEstado estado={t.estado} />
                  </TablaCelda>
                  <TablaCelda dataLabel="Prioridad">
                    <EtiquetaPrioridad prioridad={t.prioridad} />
                  </TablaCelda>
                  <TablaCelda
                    dataLabel="Creado"
                    className="text-[13px] tabular-nums text-ink-500"
                  >
                    {t.fechaCreacion}
                  </TablaCelda>
                  <TablaCelda dataLabel="Vencimiento">
                    {t.diasRestantes != null ? (
                      <ChipVencimiento dias={t.diasRestantes} />
                    ) : (
                      <span className="text-[13px] text-ink-300">—</span>
                    )}
                  </TablaCelda>
                  <TablaCelda>
                    <IconoFlechaDerecha className="h-4 w-4 text-ink-300" />
                  </TablaCelda>
                </TablaFila>
              ))
            )}
          </TablaCuerpo>
        </Tabla>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-ink-100 px-4 py-3">
          <p className="text-xs text-ink-400">
            Página {pagina.pagina} de {pagina.totalPaginas}
          </p>
          <div className="flex gap-1.5">
            {pagina.pagina > 1 ? (
              <Link
                href={hrefPagina(pagina.pagina - 1)}
                aria-label="Página anterior"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-ink-200 bg-surface text-ink-500 transition-colors hover:bg-ink-50"
              >
                <IconoFlechaIzquierda className="h-3.5 w-3.5" />
              </Link>
            ) : (
              <span
                aria-disabled="true"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-ink-200 bg-surface text-ink-300"
              >
                <IconoFlechaIzquierda className="h-3.5 w-3.5" />
              </span>
            )}
            {numerosPagina.map((numero) =>
              numero === pagina.pagina ? (
                <span
                  key={numero}
                  className="flex h-8 w-8 items-center justify-center rounded-lg bg-verde-600 text-xs font-medium text-white"
                >
                  {numero}
                </span>
              ) : (
                <Link
                  key={numero}
                  href={hrefPagina(numero)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-xs text-ink-500 transition-colors hover:bg-ink-100"
                >
                  {numero}
                </Link>
              ),
            )}
            {pagina.pagina < pagina.totalPaginas ? (
              <Link
                href={hrefPagina(pagina.pagina + 1)}
                aria-label="Página siguiente"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-ink-200 bg-surface text-ink-500 transition-colors hover:bg-ink-50"
              >
                <IconoFlechaDerecha className="h-3.5 w-3.5" />
              </Link>
            ) : (
              <span
                aria-disabled="true"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-ink-200 bg-surface text-ink-300"
              >
                <IconoFlechaDerecha className="h-3.5 w-3.5" />
              </span>
            )}
          </div>
          <SelectorTamanoPagina
            valor={tamanoPagina}
            base={`/tickets${queryBase}`}
          />
        </div>
      </Tarjeta>
    </>
  );
}
