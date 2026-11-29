import Link from "next/link";
import { FiltrosDashboard } from "@/components/filtros-dashboard";
import { GraficoBarras, BarraDistribucion } from "@/components/graficos";
import {
  IconoCalendarioReloj,
  IconoMensajePunto,
  IconoRelojAlerta,
  IconoTicket,
} from "@/components/iconos";
import { EtiquetaEstado } from "@/components/badges/etiqueta-estado";
import { CabeceraPagina } from "@/components/ui/cabecera-pagina";
import { TarjetaIndicador } from "@/components/tarjeta-indicador";
import { Tarjeta, TarjetaBody, TarjetaHeader } from "@/components/ui/tarjeta";
import { ChipVencimiento } from "@/components/badges/chip-vencimiento";
import { type SegmentoDistribucion } from "@/lib/datos";
import { listarAreas, listarSupervisoresRespuesta } from "@/lib/admin-servidor";
import { listarEmpresas } from "@/lib/contratos-servidor";
import { obtenerResumenTickets } from "@/lib/tickets-servidor";
import { listarActuacionesRecientes } from "@/lib/actuaciones-servidor";
import {
  DIAS_POR_VENCER,
  construirQueryTickets,
  fechaISO,
  filtrosTicketsDesdeDashboard,
  formatearDiasHabiles,
  formatearPromedioDias,
  hoyEnSantiago,
  normalizarPeriodo,
  sumarDiasHabiles,
  type FiltrosTickets,
  type FiltrosDashboard as ValoresFiltrosDashboard,
} from "@/lib/tickets";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = (await searchParams) ?? {};
  const valor = (clave: string) => {
    const dato = params[clave];
    return typeof dato === "string" ? dato : "";
  };

  const filtros: ValoresFiltrosDashboard = {
    periodo: normalizarPeriodo(valor("periodo")),
    desde: valor("desde"),
    hasta: valor("hasta"),
    empresa: valor("empresa"),
    area: valor("area"),
    estado: valor("estado"),
    supervisor: valor("supervisor"),
  };
  const filtrosTickets = filtrosTicketsDesdeDashboard(filtros);

  const [
    {
      total,
      porEstado,
      vencidos,
      porMes,
      porVencer,
      proximosVencer,
      respondidos,
      tiempoRespuesta,
      tiempoCierre,
    },
    actividad,
    empresas,
    areas,
    supervisores,
  ] = await Promise.all([
    obtenerResumenTickets(filtrosTickets, undefined, {
      mesesDelRango: filtros.periodo === "personalizado",
    }),
    listarActuacionesRecientes(),
    listarEmpresas(),
    listarAreas(),
    listarSupervisoresRespuesta(),
  ]);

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

  // Los KPI llevan al listado con los mismos filtros que alimentan su cuenta.
  const enlaceTickets = (extra: FiltrosTickets = {}) =>
    `/tickets${construirQueryTickets({
      ...filtrosTickets,
      todo: undefined,
      ...extra,
    })}`;
  const hoy = hoyEnSantiago();
  const enlacePorVencer = enlaceTickets({
    abiertos: "1",
    vencimiento_desde: fechaISO(hoy),
    vencimiento_hasta: sumarDiasHabiles(hoy, DIAS_POR_VENCER),
  });

  const secundarios: { label: string; value: string; detalle?: string }[] = [
    { label: "Abiertos", value: String(porEstado.ABIERTO) },
    {
      label: "Respondidos",
      value: String(respondidos),
      detalle: "Con al menos una respuesta en el historial",
    },
    {
      label: "Requiere nueva subsanación",
      value: String(porEstado.REQUIERE_NUEVA_SUBSANACION),
    },
    {
      label: "Subsanados conforme",
      value: String(porEstado.SUBSANADO_CONFORME),
    },
    { label: "Cerrados", value: String(porEstado.CERRADO) },
    {
      label: "Tiempo promedio de respuesta",
      value: formatearPromedioDias(tiempoRespuesta),
      detalle: `${tiempoRespuesta.muestra} tickets con respuesta`,
    },
    {
      label: "Tiempo promedio de cierre",
      value: formatearPromedioDias(tiempoCierre),
      detalle: `${tiempoCierre.muestra} tickets cerrados`,
    },
  ];

  return (
    <>
      <CabeceraPagina
        titulo="Reportes"
        descripcion="Indicadores de fiscalización"
      />

      <FiltrosDashboard
        filtros={filtros}
        catalogos={{
          empresas,
          areas: areas.filter((area) => area.activa).map((area) => area.nombre),
          supervisores,
        }}
      />

      <div className="grid grid-cols-1 gap-4 min-[360px]:grid-cols-2 xl:grid-cols-4">
        <TarjetaIndicador
          label="Total de tickets"
          value={String(total)}
          icon={<IconoTicket className="h-4 w-4" />}
          href={enlaceTickets()}
        />
        <TarjetaIndicador
          label="Pendientes de revisión"
          value={String(porEstado.RESPONDIDO)}
          detail="Respuesta de la empresa sin revisar"
          icon={<IconoMensajePunto className="h-4 w-4" />}
          tone="violeta"
          href={enlaceTickets({ estado: "RESPONDIDO" })}
        />
        <TarjetaIndicador
          label="Vencidos"
          value={String(vencidos)}
          detail="Plazo vencido, ticket sin cerrar"
          icon={<IconoRelojAlerta className="h-4 w-4" />}
          tone="rojo"
          href={enlaceTickets({ vencidos: "1" })}
        />
        <TarjetaIndicador
          label="Por vencer"
          value={String(porVencer)}
          detail={`Próximos ${formatearDiasHabiles(DIAS_POR_VENCER)}`}
          icon={<IconoCalendarioReloj className="h-4 w-4" />}
          tone="amarillo"
          href={enlacePorVencer}
        />
      </div>

      <Tarjeta className="mt-4">
        <TarjetaHeader
          title="Indicadores de gestión"
          description="Conteos por estado y tiempos promedio del periodo filtrado"
        />
        <TarjetaBody>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-4 sm:grid-cols-4 xl:grid-cols-7">
            {secundarios.map((item) => (
              <div
                key={item.label}
                className="flex min-w-0 flex-col border-l-2 border-ink-100 pl-3"
              >
                <dt className="text-xs font-semibold uppercase tracking-[0.08em] text-ink-400 break-words">
                  {item.label}
                </dt>
                <dd
                  className="mt-auto pt-1 text-xl font-bold tabular-nums text-ink-900"
                  title={item.detalle}
                >
                  {item.value}
                </dd>
              </div>
            ))}
          </dl>
        </TarjetaBody>
      </Tarjeta>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Tarjeta className="flex flex-col lg:col-span-2">
          <TarjetaHeader
            title="Tickets creados por mes"
            description={
              filtros.periodo === "personalizado"
                ? "Meses del rango consultado"
                : "Últimos 9 meses"
            }
          />
          <TarjetaBody className="flex flex-1 flex-col">
            <GraficoBarras datos={porMes} />
          </TarjetaBody>
        </Tarjeta>
        <Tarjeta>
          <TarjetaHeader
            title="Plazos críticos"
            description="Los plazos más próximos, vencidos primero"
          />
          <TarjetaBody className="space-y-2 p-3">
            {proximosVencer.map((t) => (
              <Link
                key={t.codigo}
                href={`/tickets/${t.codigo}`}
                className="flex flex-col gap-1.5 rounded-lg border-2 border-ink-200/80 px-3 py-2.5 transition-all hover:-translate-y-0.5 hover:border-verde-300 hover:bg-verde-50/40 hover:shadow-panel"
              >
                <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
                  <p className="whitespace-nowrap font-mono text-sm font-bold text-verde-700">
                    {t.codigo}
                  </p>
                  <div className="ml-auto shrink-0">
                    {t.diasRestantes != null ? (
                      <ChipVencimiento dias={t.diasRestantes} />
                    ) : null}
                  </div>
                </div>
                <p className="truncate text-xs text-ink-400">{t.empresa}</p>
              </Link>
            ))}
            {proximosVencer.length === 0 ? (
              <p className="px-1 py-2 text-xs text-ink-400">
                No hay tickets con plazo pendiente.
              </p>
            ) : null}
          </TarjetaBody>
        </Tarjeta>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-5">
        <Tarjeta className="lg:col-span-2">
          <TarjetaHeader
            title="Distribución por estado"
            description="Composición de la cartera actual"
          />
          <TarjetaBody>
            <BarraDistribucion segmentos={segmentos} />
          </TarjetaBody>
        </Tarjeta>
        <Tarjeta className="lg:col-span-3">
          <TarjetaHeader
            title="Actividad reciente"
            description="Últimos movimientos de la bitácora de tus tickets"
          />
          <TarjetaBody className="space-y-2 p-3">
            {actividad.map((a) => (
              <Link
                key={a.id}
                href={`/tickets/${a.codigo}`}
                className="flex flex-wrap items-center gap-3 rounded-lg border-2 border-ink-200/80 px-3 py-2.5 transition-all hover:-translate-y-0.5 hover:border-ink-300 hover:bg-ink-50/60 sm:flex-nowrap"
              >
                <div className="flex min-w-0 flex-1 basis-full items-center gap-3 sm:basis-0">
                  <span className="whitespace-nowrap rounded bg-ink-100 px-1.5 py-0.5 font-mono text-xs font-semibold text-ink-700">
                    {a.codigo}
                  </span>
                  <p className="truncate text-sm text-ink-600">{a.texto}</p>
                </div>
                <div className="ml-auto flex flex-wrap items-center gap-x-3 gap-y-1">
                  <EtiquetaEstado estado={a.estado} />
                  <span className="whitespace-nowrap text-xs tabular-nums text-ink-400 sm:w-[6.5rem] sm:text-right">
                    {a.cuando}
                  </span>
                </div>
              </Link>
            ))}
            {actividad.length === 0 ? (
              <p className="px-1 py-2 text-xs text-ink-400">
                Sin movimientos recientes en la bitácora.
              </p>
            ) : null}
          </TarjetaBody>
        </Tarjeta>
      </div>
    </>
  );
}
