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
import { Tarjeta, TarjetaHeader } from "@/components/ui/tarjeta";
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
import { FilaCliqueable } from "@/components/ui/fila-cliqueable";
import { ChipVencimiento } from "@/components/badges/chip-vencimiento";
import { CabeceraPagina } from "@/components/ui/cabecera-pagina";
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
import { getRol } from "@/lib/sesion";
import { listarTickets } from "@/lib/tickets-servidor";
import {
  construirQueryTickets,
  normalizarTamanoPagina,
  type FiltrosTickets,
} from "@/lib/tickets";

const CAMPOS_AVANZADOS = [
  "area",
  "supervisor",
  "creador",
  "fecha_desde",
  "fecha_hasta",
  "vencimiento_desde",
  "vencimiento_hasta",
  "cierre_desde",
  "cierre_hasta",
] as const satisfies readonly (keyof FiltrosTickets)[];

function RangoFechas({
  titulo,
  nombreDesde,
  nombreHasta,
  desde,
  hasta,
}: {
  titulo: string;
  nombreDesde: string;
  nombreHasta: string;
  desde: string;
  hasta: string;
}) {
  return (
    <div>
      <p className="mb-1.5 text-xs font-medium uppercase tracking-[0.08em] text-ink-500">
        {titulo}
      </p>
      <div className="grid grid-cols-2 gap-2">
        <CampoTexto
          type="date"
          name={nombreDesde}
          defaultValue={desde}
          aria-label={`${titulo} desde`}
        />
        <CampoTexto
          type="date"
          name={nombreHasta}
          defaultValue={hasta}
          aria-label={`${titulo} hasta`}
        />
      </div>
    </div>
  );
}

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
    q: valor("q"),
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
    vencidos: valor("vencidos"),
    abiertos: valor("abiertos"),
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
  const filtrosAvanzadosActivos = CAMPOS_AVANZADOS.filter((clave) =>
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
      <CabeceraPagina
        titulo="Tickets"
        descripcion={
          esSupervisor
            ? "Observaciones de fiscalización asignadas a su empresa."
            : "Gestión de observaciones de fiscalización en terreno."
        }
        acciones={
          esSupervisor ? null : (
            <BotonEnlace
              icon={<IconoMas className="h-4 w-4" />}
              href="/tickets/nuevo"
            >
              Nuevo ticket
            </BotonEnlace>
          )
        }
      />

      <Tarjeta className="mb-4 overflow-hidden">
        <form method="get" action="/tickets">
          <input type="hidden" name="page_size" value={tamanoPagina} />
          {filtros.vencidos === "1" ? (
            <input type="hidden" name="vencidos" value="1" />
          ) : null}
          {filtros.abiertos === "1" ? (
            <input type="hidden" name="abiertos" value="1" />
          ) : null}
          <div className="grid grid-cols-1 items-end gap-3 border-b border-ink-100 px-4 py-4 sm:grid-cols-2 sm:px-5 lg:grid-cols-5">
            <div className="sm:col-span-2">
              <Campo label="Búsqueda rápida">
                <CampoTexto
                  name="q"
                  defaultValue={filtros.q || filtros.codigo}
                  placeholder="Código, palabra clave o empresa"
                />
              </Campo>
            </div>
            <Selector
              name="empresa"
              defaultValue={filtros.empresa}
              aria-label="Empresa"
            >
              <option value="">Empresa: todas</option>
              {empresas.map((e) => (
                <option key={e.rut} value={e.rut}>
                  {etiquetaEmpresa(e, empresas)}
                </option>
              ))}
            </Selector>
            <Selector
              name="estado"
              defaultValue={filtros.estado}
              aria-label="Estado"
            >
              <option value="">Estado: todos</option>
              {ESTADOS.map((e) => (
                <option key={e} value={e}>
                  {ESTADO_LABEL[e]}
                </option>
              ))}
            </Selector>
            <Selector
              name="prioridad"
              defaultValue={filtros.prioridad}
              aria-label="Prioridad"
            >
              <option value="">Prioridad: todas</option>
              {prioridades
                .filter((p) => p.activa)
                .map((p) => (
                  <option key={p.codigo} value={p.codigo}>
                    {p.nombre}
                  </option>
                ))}
            </Selector>
          </div>

          <FiltrosDesplegables
            key={queryBase}
            activos={filtrosAvanzadosActivos}
            abiertoInicial={filtrosAvanzadosActivos > 0}
            textoBoton="Más filtros"
            textoBotonAbierto="Menos filtros"
            botonPrimero
            acciones={
              <>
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
              </>
            }
          >
            <div className="grid grid-cols-1 items-start gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <Campo label="Área">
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
              </Campo>
              <Campo label="Supervisor que respondió">
                <Selector name="supervisor" defaultValue={filtros.supervisor}>
                  <option value="">Supervisor que respondió: todos</option>
                  {supervisores.map((s) => (
                    <option key={s.id} value={String(s.id)}>
                      {s.nombre}
                      {s.rut ? ` · ${s.rut}` : ""}
                    </option>
                  ))}
                </Selector>
              </Campo>
              {esSupervisor ? null : (
                <Campo label="Creador">
                  <Selector name="creador" defaultValue={filtros.creador}>
                    <option value="">Creador: todos</option>
                    {CREADORES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </Selector>
                </Campo>
              )}
              <RangoFechas
                titulo="Fecha de creación"
                nombreDesde="fecha_desde"
                nombreHasta="fecha_hasta"
                desde={filtros.fecha_desde ?? ""}
                hasta={filtros.fecha_hasta ?? ""}
              />
              <RangoFechas
                titulo="Fecha de vencimiento"
                nombreDesde="vencimiento_desde"
                nombreHasta="vencimiento_hasta"
                desde={filtros.vencimiento_desde ?? ""}
                hasta={filtros.vencimiento_hasta ?? ""}
              />
              <RangoFechas
                titulo="Fecha de cierre"
                nombreDesde="cierre_desde"
                nombreHasta="cierre_hasta"
                desde={filtros.cierre_desde ?? ""}
                hasta={filtros.cierre_hasta ?? ""}
              />
            </div>
          </FiltrosDesplegables>
        </form>
      </Tarjeta>

      <Tarjeta className="overflow-hidden fichas-lista">
        <TarjetaHeader
          title="Listado de tickets"
          description={`Mostrando ${pagina.tickets.length} de ${pagina.total} resultados${
            filtros.vencidos === "1"
              ? " · Vencidos sin cerrar"
              : filtros.abiertos === "1"
                ? " · No cerrados"
                : ""
          }`}
        />
        <Tabla fija>
          <TablaCabecera>
            <TablaFila>
              <TablaEncabezado className="w-36">Código</TablaEncabezado>
              <TablaEncabezado>Empresa</TablaEncabezado>
              <TablaEncabezado className="w-36">Área</TablaEncabezado>
              <TablaEncabezado className="w-44">Estado</TablaEncabezado>
              <TablaEncabezado className="w-28">Prioridad</TablaEncabezado>
              <TablaEncabezado className="hidden w-28 2xl:table-cell">
                Creado
              </TablaEncabezado>
              <TablaEncabezado className="w-52">Vencimiento</TablaEncabezado>
            </TablaFila>
          </TablaCabecera>
          <TablaCuerpo>
            {pagina.tickets.length === 0 ? (
              <TablaFila>
                <TablaCelda
                  colSpan={7}
                  className="py-8 text-center text-sm text-ink-400"
                >
                  No se encontraron tickets con los filtros aplicados.
                </TablaCelda>
              </TablaFila>
            ) : (
              pagina.tickets.map((t) => (
                <FilaCliqueable
                  key={t.codigo}
                  href={`/tickets/${t.codigo}`}
                  label={`Abrir ticket ${t.codigo}`}
                >
                  <TablaCelda className="ficha-titulo">
                    <span className="rounded bg-ink-100 px-1.5 py-0.5 font-mono text-xs font-bold text-verde-700">
                      {t.codigo}
                    </span>
                  </TablaCelda>
                  <TablaCelda
                    dataLabel="Empresa"
                    title={t.empresa}
                    className="ficha-completa max-w-72 truncate text-sm"
                  >
                    {t.empresa}
                  </TablaCelda>
                  <TablaCelda
                    dataLabel="Área"
                    title={t.area}
                    className="ficha-completa truncate text-sm text-ink-500"
                  >
                    {t.area}
                  </TablaCelda>
                  <TablaCelda dataLabel="Estado">
                    <EtiquetaEstado
                      estado={t.estado}
                      className="whitespace-normal"
                    />
                  </TablaCelda>
                  <TablaCelda dataLabel="Prioridad">
                    <EtiquetaPrioridad prioridad={t.prioridad} />
                  </TablaCelda>
                  <TablaCelda
                    dataLabel="Creado"
                    className="hidden text-sm tabular-nums text-ink-500 2xl:table-cell"
                  >
                    {t.fechaCreacion}
                  </TablaCelda>
                  <TablaCelda dataLabel="Vencimiento">
                    {t.diasRestantes != null ? (
                      <ChipVencimiento dias={t.diasRestantes} />
                    ) : (
                      <span className="text-sm text-ink-300">—</span>
                    )}
                  </TablaCelda>
                </FilaCliqueable>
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
