import Link from "next/link";
import { redirect } from "next/navigation";
import { EtiquetaVigencia } from "@/components/contratos/etiqueta-vigencia";
import { IconoFlechaDerecha, IconoMas } from "@/components/iconos";
import { BotonEnlace } from "@/components/ui/boton-enlace";
import { CabeceraPagina } from "@/components/ui/cabecera-pagina";
import { Tarjeta, TarjetaBody, TarjetaHeader } from "@/components/ui/tarjeta";
import {
  Tabla,
  TablaCuerpo,
  TablaCelda,
  TablaEncabezado,
  TablaCabecera,
  TablaFila,
} from "@/components/ui/tabla";
import { verificarSesion } from "@/lib/sesion";
import { listarContratos } from "@/lib/contratos-servidor";

export default async function ContratosPage({
  searchParams,
}: {
  searchParams: Promise<{ contrato?: string | string[] }>;
}) {
  const { contrato } = await searchParams;
  const codigoAnterior = Array.isArray(contrato) ? contrato[0] : contrato;
  if (codigoAnterior) {
    redirect(`/contratos/${encodeURIComponent(codigoAnterior)}`);
  }

  const usuario = await verificarSesion();
  if (usuario.rol === "EMPRESA") redirect("/tickets");
  const contratos = await listarContratos();

  return (
    <>
      <CabeceraPagina
        titulo="Contratos"
        descripcion="Catastro de contratos fiscalizados por la municipalidad."
        acciones={
          <BotonEnlace
            icon={<IconoMas className="h-4 w-4" />}
            href="/contratos/nuevo"
          >
            Nuevo contrato
          </BotonEnlace>
        }
      />

      <Tarjeta className="tabla-admin overflow-hidden">
        <TarjetaHeader
          title="Listado de contratos"
          description={`${contratos.length} contratos registrados`}
        />
        <TarjetaBody className="p-0">
          <Tabla fija>
            <TablaCabecera>
              <TablaFila>
                <TablaEncabezado className="w-28">Código</TablaEncabezado>
                <TablaEncabezado className="w-28">Estado</TablaEncabezado>
                <TablaEncabezado>Nombre del contrato</TablaEncabezado>
                <TablaEncabezado className="w-72">Empresa</TablaEncabezado>
                <TablaEncabezado className="w-28">Inicio</TablaEncabezado>
                <TablaEncabezado className="w-28">Término</TablaEncabezado>
                <TablaEncabezado className="w-10">
                  <span className="sr-only">Acciones</span>
                </TablaEncabezado>
              </TablaFila>
            </TablaCabecera>
            <TablaCuerpo>
              {contratos.length === 0 ? (
                <TablaFila>
                  <TablaCelda
                    colSpan={7}
                    className="py-8 text-center text-sm text-ink-400"
                  >
                    No hay contratos registrados. Crea el primer contrato para
                    asociarlo a las empresas fiscalizadas.
                  </TablaCelda>
                </TablaFila>
              ) : (
                contratos.map((c) => (
                  <TablaFila key={c.codigo}>
                    <TablaCelda>
                      <Link
                        href={`/contratos/${encodeURIComponent(c.codigo)}`}
                        className="font-mono text-sm font-medium text-verde-700 transition-colors hover:text-verde-800 hover:underline"
                      >
                        {c.codigo}
                      </Link>
                    </TablaCelda>
                    <TablaCelda dataLabel="Estado">
                      <EtiquetaVigencia contrato={c} />
                    </TablaCelda>
                    <TablaCelda
                      dataLabel="Nombre del contrato"
                      title={c.nombre}
                      className="truncate text-sm font-medium text-ink-800"
                    >
                      {c.nombre}
                    </TablaCelda>
                    <TablaCelda
                      dataLabel="Empresa"
                      title={`${c.empresa} (${c.rutEmpresa})`}
                      className="text-sm"
                    >
                      <div className="flex w-full min-w-0 flex-col gap-0.5 sm:flex-row sm:items-baseline sm:gap-2">
                        <span className="min-w-0 font-medium text-ink-800 sm:truncate">
                          {c.empresa}
                        </span>
                        <span className="shrink-0 font-mono text-xs text-ink-400">
                          {c.rutEmpresa}
                        </span>
                      </div>
                    </TablaCelda>
                    <TablaCelda
                      dataLabel="Fecha de inicio"
                      className="text-sm tabular-nums text-ink-500"
                    >
                      {c.fechaInicio}
                    </TablaCelda>
                    <TablaCelda
                      dataLabel="Fecha de término"
                      className="text-sm tabular-nums text-ink-500"
                    >
                      {c.fechaTermino}
                    </TablaCelda>
                    <TablaCelda>
                      <Link
                        href={`/contratos/${encodeURIComponent(c.codigo)}`}
                        aria-label={`Ver contrato ${c.codigo}`}
                        className="inline-flex text-ink-300 transition-colors hover:text-verde-700"
                      >
                        <IconoFlechaDerecha className="h-4 w-4" />
                      </Link>
                    </TablaCelda>
                  </TablaFila>
                ))
              )}
            </TablaCuerpo>
          </Tabla>
        </TarjetaBody>
      </Tarjeta>
    </>
  );
}
