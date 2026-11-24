import Link from "next/link";
import { redirect } from "next/navigation";

import {
  IconoArchivoTexto,
  IconoBuscar,
  IconoCerrar,
  IconoFlechaDerecha,
  IconoFlechaIzquierda,
} from "@/components/iconos";
import { Boton, clasesBoton } from "@/components/ui/boton";
import { BotonEnlace } from "@/components/ui/boton-enlace";
import { CabeceraPagina } from "@/components/ui/cabecera-pagina";
import { Campo, CampoTexto } from "@/components/ui/campo";
import { Selector } from "@/components/ui/selector";
import { Tarjeta, TarjetaHeader } from "@/components/ui/tarjeta";
import {
  Tabla,
  TablaCabecera,
  TablaCelda,
  TablaCuerpo,
  TablaEncabezado,
  TablaFila,
} from "@/components/ui/tabla";
import {
  ACCIONES_AUDITORIA,
  construirQueryAuditoria,
  etiquetaUsuarioAuditoria,
  formatearFechaHoraAuditoria,
  urlExportarAuditoria,
  type FiltrosAuditoria,
} from "@/lib/auditoria";
import { listarAuditoria } from "@/lib/auditoria-servidor";
import { verificarSesion } from "@/lib/sesion";

export default async function AuditoriaPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const usuario = await verificarSesion();
  const sinAcceso =
    usuario.rol !== "MUNICIPAL" || usuario.cargo !== "ADMINISTRADOR";
  if (sinAcceso) redirect("/dashboard");

  const params = await searchParams;
  const valor = (clave: string) => {
    const dato = params[clave];
    return typeof dato === "string" ? dato : "";
  };

  const filtros: FiltrosAuditoria = {
    q: valor("q"),
    accion: valor("accion"),
    desde: valor("desde"),
    hasta: valor("hasta"),
    page: valor("page") || undefined,
  };

  const pagina = await listarAuditoria(filtros);
  const base = `/admin/auditoria${construirQueryAuditoria({
    q: filtros.q,
    accion: filtros.accion,
    desde: filtros.desde,
    hasta: filtros.hasta,
  })}`;
  const hrefPagina = (numero: number) =>
    `${base}${base.includes("?") ? "&" : "?"}page=${numero}`;

  return (
    <>
      <CabeceraPagina
        titulo="Auditoría"
        descripcion="Registro de solo lectura con las acciones realizadas en la plataforma."
        acciones={
          <a
            href={urlExportarAuditoria(filtros)}
            className={clasesBoton({ variant: "secondary" })}
          >
            <IconoArchivoTexto className="h-4 w-4" />
            Exportar CSV
          </a>
        }
      />

      <Tarjeta className="mb-4 overflow-hidden">
        <form method="get" action="/admin/auditoria">
          <div className="grid grid-cols-1 items-end gap-3 px-4 py-4 sm:grid-cols-2 sm:px-5 lg:grid-cols-5">
            <div className="sm:col-span-2">
              <Campo label="Búsqueda">
                <CampoTexto
                  name="q"
                  defaultValue={filtros.q}
                  placeholder="Usuario, identificador o detalle"
                />
              </Campo>
            </div>
            <Campo label="Acción">
              <Selector name="accion" defaultValue={filtros.accion}>
                <option value="">Todas las acciones</option>
                {ACCIONES_AUDITORIA.map((accion) => (
                  <option key={accion.valor} value={accion.valor}>
                    {accion.label}
                  </option>
                ))}
              </Selector>
            </Campo>
            <Campo label="Desde">
              <CampoTexto type="date" name="desde" defaultValue={filtros.desde} />
            </Campo>
            <Campo label="Hasta">
              <CampoTexto type="date" name="hasta" defaultValue={filtros.hasta} />
            </Campo>
          </div>
          <div className="flex flex-wrap justify-end gap-2 border-t border-ink-100 px-4 py-3 sm:px-5">
            <BotonEnlace
              href="/admin/auditoria"
              variant="secondary"
              icon={<IconoCerrar className="h-3.5 w-3.5" />}
            >
              Limpiar
            </BotonEnlace>
            <Boton type="submit" icon={<IconoBuscar className="h-4 w-4" />}>
              Filtrar
            </Boton>
          </div>
        </form>
      </Tarjeta>

      <Tarjeta className="tabla-admin overflow-hidden">
        <TarjetaHeader
          title="Movimientos registrados"
          description={`${pagina.total} registros · Página ${pagina.pagina} de ${pagina.totalPaginas}`}
        />
        <Tabla>
          <TablaCabecera>
            <TablaFila>
              <TablaEncabezado className="w-36">Fecha y hora</TablaEncabezado>
              <TablaEncabezado>Usuario</TablaEncabezado>
              <TablaEncabezado>Acción</TablaEncabezado>
              <TablaEncabezado>Registro</TablaEncabezado>
              <TablaEncabezado>Detalle</TablaEncabezado>
            </TablaFila>
          </TablaCabecera>
          <TablaCuerpo>
            {pagina.registros.length === 0 ? (
              <TablaFila>
                <TablaCelda
                  colSpan={5}
                  className="py-8 text-center text-sm text-ink-400"
                >
                  No hay movimientos con los filtros aplicados.
                </TablaCelda>
              </TablaFila>
            ) : (
              pagina.registros.map((registro) => (
                <TablaFila key={registro.id}>
                  <TablaCelda className="text-sm tabular-nums text-ink-500">
                    {formatearFechaHoraAuditoria(registro.created_at)}
                  </TablaCelda>
                  <TablaCelda dataLabel="Usuario" className="text-sm">
                    <p className="font-medium text-ink-800">
                      {etiquetaUsuarioAuditoria(registro)}
                    </p>
                    {registro.usuario_rol_label ? (
                      <p className="text-xs text-ink-400">
                        {registro.usuario_rol_label}
                      </p>
                    ) : null}
                  </TablaCelda>
                  <TablaCelda
                    dataLabel="Acción"
                    className="whitespace-normal text-sm text-ink-700"
                  >
                    {registro.accion_label}
                  </TablaCelda>
                  <TablaCelda dataLabel="Registro" className="text-sm">
                    <span className="font-medium text-ink-700">
                      {registro.entidad || "—"}
                    </span>
                    {registro.entidad_id ? (
                      <span className="ml-1.5 font-mono text-xs text-ink-500">
                        {registro.entidad_id}
                      </span>
                    ) : null}
                  </TablaCelda>
                  <TablaCelda
                    dataLabel="Detalle"
                    title={registro.detalle}
                    className="max-w-96 truncate text-xs text-ink-500"
                  >
                    {registro.detalle || "—"}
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
        </div>
      </Tarjeta>
    </>
  );
}
