"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useEffect,
  useId,
  useRef,
  useState,
  type MouseEvent as MouseEventReact,
} from "react";
import { FiltrosDesplegables } from "@/components/filtros-desplegables";
import {
  IconoArchivoTexto,
  IconoCerrar,
  IconoFlechaAbajo,
} from "@/components/iconos";
import { Boton } from "@/components/ui/boton";
import { BotonEnlace } from "@/components/ui/boton-enlace";
import { Campo, CampoTexto } from "@/components/ui/campo";
import { Selector } from "@/components/ui/selector";
import { Tarjeta } from "@/components/ui/tarjeta";
import { ESTADOS } from "@/lib/datos";
import { etiquetaEmpresa, type EmpresaDTO } from "@/lib/contratos";
import {
  construirQueryDashboard,
  construirQueryReporte,
  ETIQUETA_PERIODO,
  etiquetaRango,
  fechaDesdePeriodo,
  fechaISO,
  hoyEnSantiago,
  normalizarPeriodo,
  type AlcanceReporte,
  type FiltrosDashboard as ValoresFiltrosDashboard,
  type PeriodoReporte,
} from "@/lib/tickets";

export interface CatalogosFiltros {
  empresas: EmpresaDTO[];
  areas: string[];
  supervisores: { id: number; nombre: string; rut?: string | null }[];
}

export function FiltrosDashboard({
  filtros,
  catalogos,
}: {
  filtros: ValoresFiltrosDashboard;
  catalogos: CatalogosFiltros;
}) {
  const router = useRouter();
  const [generandoPdf, setGenerandoPdf] = useState(false);
  const [reporteAbierto, setReporteAbierto] = useState(false);
  const refReporte = useRef<HTMLDivElement>(null);
  const idOpcionesReporte = useId();

  const periodo = normalizarPeriodo(filtros.periodo);
  const desde = filtros.desde ?? "";
  const hasta = filtros.hasta ?? "";
  const empresa = filtros.empresa ?? "";
  const area = filtros.area ?? "";
  const estado = filtros.estado ?? "";
  const supervisor = filtros.supervisor ?? "";

  useEffect(() => {
    if (!generandoPdf) return;
    const previo = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previo;
    };
  }, [generandoPdf]);

  useEffect(() => {
    if (!reporteAbierto) return;

    const alPresionarFuera = (evento: globalThis.MouseEvent) => {
      if (!refReporte.current?.contains(evento.target as Node)) {
        setReporteAbierto(false);
      }
    };
    const alPresionarEscape = (evento: KeyboardEvent) => {
      if (evento.key === "Escape") setReporteAbierto(false);
    };

    document.addEventListener("mousedown", alPresionarFuera);
    document.addEventListener("keydown", alPresionarEscape);
    return () => {
      document.removeEventListener("mousedown", alPresionarFuera);
      document.removeEventListener("keydown", alPresionarEscape);
    };
  }, [reporteAbierto]);

  const enlaceReporte = (alcance: AlcanceReporte) =>
    `/dashboard/imprimir${construirQueryReporte(
      { periodo, desde, hasta, empresa, area, estado, supervisor },
      alcance,
    )}`;

  const alElegirAlcance = (evento: MouseEventReact<HTMLAnchorElement>) => {
    setReporteAbierto(false);
    if (
      evento.button !== 0 ||
      evento.metaKey ||
      evento.ctrlKey ||
      evento.shiftKey ||
      evento.altKey
    ) {
      return;
    }
    setGenerandoPdf(true);
  };

  const filtrosActivos = [
    periodo !== "30",
    Boolean(empresa),
    Boolean(area),
    Boolean(estado),
    Boolean(supervisor),
  ].filter(Boolean).length;
  const hayFiltrosActivos = filtrosActivos > 0;

  const actualizarFiltro = (parcial: Partial<ValoresFiltrosDashboard>) => {
    if (generandoPdf) return;
    const siguiente: ValoresFiltrosDashboard = {
      periodo,
      desde,
      hasta,
      empresa,
      area,
      estado,
      supervisor,
      ...parcial,
    };
    const query = construirQueryDashboard(siguiente);
    router.push(`/dashboard${query}`);
  };

  const alCambiarPeriodo = (siguiente: PeriodoReporte) => {
    if (siguiente === "personalizado") {
      actualizarFiltro({
        periodo: siguiente,
        desde: desde || fechaDesdePeriodo("30"),
        hasta: hasta || fechaISO(hoyEnSantiago()),
      });
      return;
    }
    actualizarFiltro({ periodo: siguiente, desde: "", hasta: "" });
  };

  return (
    <>
      <Tarjeta className="mb-4">
        <FiltrosDesplegables
          activos={filtrosActivos}
          abiertoInicial={hayFiltrosActivos}
          resumen={
            <>
              Periodo:{" "}
              <span className="font-medium text-ink-700">
                {periodo === "personalizado"
                  ? etiquetaRango(desde, hasta)
                  : ETIQUETA_PERIODO[periodo]}
              </span>
            </>
          }
          acciones={
            <div ref={refReporte} className="relative">
              <Boton
                variant="secondary"
                aria-expanded={reporteAbierto}
                aria-controls={idOpcionesReporte}
                disabled={generandoPdf}
                onClick={() => setReporteAbierto((abierto) => !abierto)}
                icon={<IconoArchivoTexto className="h-4 w-4" />}
              >
                {generandoPdf ? "Generando reporte…" : "Generar reporte PDF"}
                <IconoFlechaAbajo
                  className={`-mr-1 ml-0.5 h-3.5 w-3.5 text-ink-400 transition-transform duration-200 ${
                    reporteAbierto ? "rotate-180" : ""
                  }`}
                />
              </Boton>
              <div
                id={idOpcionesReporte}
                inert={!reporteAbierto}
                className={`absolute right-0 top-full z-20 mt-2 w-52 origin-top-right overflow-hidden rounded-lg border border-ink-200 bg-surface shadow-panel transition-all duration-150 ease-out motion-reduce:transition-none ${
                  reporteAbierto
                    ? "reporte-menu-abierto visible translate-y-0 scale-100 opacity-100"
                    : "invisible -translate-y-1 scale-95 opacity-0"
                }`}
              >
                <Link
                  href={enlaceReporte("resumen")}
                  onClick={alElegirAlcance}
                  className="block px-3 py-2.5 text-[13px] text-ink-700 transition-colors hover:bg-ink-50 hover:text-ink-900 focus-visible:bg-ink-50 focus-visible:outline-none"
                >
                  Resumen
                </Link>
                <Link
                  href={enlaceReporte("detalle")}
                  onClick={alElegirAlcance}
                  className="block border-t border-ink-100 px-3 py-2.5 text-[13px] text-ink-700 transition-colors hover:bg-ink-50 hover:text-ink-900 focus-visible:bg-ink-50 focus-visible:outline-none"
                >
                  Detalle completo
                </Link>
              </div>
            </div>
          }
        >
          <form method="get" action="/dashboard">
            <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label
                  htmlFor="filtro-periodo"
                  className="mb-1.5 block text-[11px] font-medium uppercase tracking-[0.08em] text-ink-500"
                >
                  Periodo
                </label>
                <Selector
                  id="filtro-periodo"
                  name="periodo"
                  value={periodo}
                  disabled={generandoPdf}
                  onChange={(e) =>
                    alCambiarPeriodo(e.target.value as PeriodoReporte)
                  }
                >
                  <option value="30">Últimos 30 días</option>
                  <option value="90">Últimos 90 días</option>
                  <option value="365">Este año</option>
                  <option value="todo">Todo el periodo</option>
                  <option value="personalizado">Rango personalizado</option>
                </Selector>
              </div>

              {periodo === "personalizado" ? (
                <>
                  <Campo label="Desde">
                    <CampoTexto
                      type="date"
                      name="desde"
                      value={desde}
                      max={hasta || undefined}
                      disabled={generandoPdf}
                      onChange={(e) =>
                        actualizarFiltro({ desde: e.target.value })
                      }
                    />
                  </Campo>
                  <Campo label="Hasta">
                    <CampoTexto
                      type="date"
                      name="hasta"
                      value={hasta}
                      min={desde || undefined}
                      disabled={generandoPdf}
                      onChange={(e) =>
                        actualizarFiltro({ hasta: e.target.value })
                      }
                    />
                  </Campo>
                </>
              ) : null}

              <div>
                <label
                  htmlFor="filtro-empresa"
                  className="mb-1.5 block text-[11px] font-medium uppercase tracking-[0.08em] text-ink-500"
                >
                  Empresa
                </label>
                <Selector
                  id="filtro-empresa"
                  name="empresa"
                  value={empresa}
                  disabled={generandoPdf}
                  onChange={(e) => actualizarFiltro({ empresa: e.target.value })}
                >
                  <option value="">Todas</option>
                  {catalogos.empresas.map((e) => (
                    <option key={e.rut} value={e.rut}>
                      {etiquetaEmpresa(e, catalogos.empresas)}
                    </option>
                  ))}
                </Selector>
              </div>

              <div>
                <label
                  htmlFor="filtro-area"
                  className="mb-1.5 block text-[11px] font-medium uppercase tracking-[0.08em] text-ink-500"
                >
                  Área
                </label>
                <Selector
                  id="filtro-area"
                  name="area"
                  value={area}
                  disabled={generandoPdf}
                  onChange={(e) => actualizarFiltro({ area: e.target.value })}
                >
                  <option value="">Todas</option>
                  {catalogos.areas.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </Selector>
              </div>

              <div>
                <label
                  htmlFor="filtro-estado"
                  className="mb-1.5 block text-[11px] font-medium uppercase tracking-[0.08em] text-ink-500"
                >
                  Estado
                </label>
                <Selector
                  id="filtro-estado"
                  name="estado"
                  value={estado}
                  disabled={generandoPdf}
                  onChange={(e) => actualizarFiltro({ estado: e.target.value })}
                >
                  <option value="">Todos</option>
                  {ESTADOS.map((e) => (
                    <option key={e} value={e}>
                      {e.replaceAll("_", " ")}
                    </option>
                  ))}
                </Selector>
              </div>

              <div>
                <label
                  htmlFor="filtro-supervisor"
                  className="mb-1.5 block text-[11px] font-medium uppercase tracking-[0.08em] text-ink-500"
                >
                  Supervisor que respondió
                </label>
                <Selector
                  id="filtro-supervisor"
                  name="supervisor"
                  value={String(catalogos.supervisores.find((s) => s.nombre === supervisor || s.rut === supervisor)?.id ?? supervisor)}
                  disabled={generandoPdf}
                  onChange={(e) =>
                    actualizarFiltro({ supervisor: e.target.value })
                  }
                >
                  <option value="">Todos</option>
                  {catalogos.supervisores.map((s) => (
                    <option key={s.id} value={String(s.id)}>
                      {s.nombre}{s.rut ? ` · ${s.rut}` : ""}
                    </option>
                  ))}
                </Selector>
              </div>
            </div>

            {hayFiltrosActivos ? (
              <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-ink-100 pt-4">
                <BotonEnlace
                  href="/dashboard"
                  variant="secondary"
                  aria-disabled={generandoPdf}
                  tabIndex={generandoPdf ? -1 : undefined}
                  onClick={(e) => {
                    if (generandoPdf) e.preventDefault();
                  }}
                  className={generandoPdf ? "pointer-events-none opacity-50" : ""}
                  icon={<IconoCerrar className="h-3.5 w-3.5" />}
                >
                  Limpiar
                </BotonEnlace>
              </div>
            ) : null}
          </form>
        </FiltrosDesplegables>
      </Tarjeta>

      {generandoPdf ? (
        <div
          role="status"
          aria-live="polite"
          aria-label="Generando reporte PDF"
          className="modal-fondo fixed inset-0 z-50 flex flex-col items-center justify-center gap-5 bg-black/70 px-4 text-white"
        >
          <span className="loader-reporte" aria-hidden="true" />
          <div className="text-center">
            <p className="text-sm font-medium tracking-wide text-white">
              Generando reporte PDF…
            </p>
            <p className="mt-1 text-xs text-white/70">
              Recopilando antecedentes y fotografías de los tickets
            </p>
          </div>
        </div>
      ) : null}
    </>
  );
}
