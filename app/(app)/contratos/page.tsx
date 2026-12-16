import { redirect } from "next/navigation";
import { EtiquetaVigencia } from "@/components/contratos/etiqueta-vigencia";
import { IconoMas } from "@/components/iconos";
import { BotonEnlace } from "@/components/ui/boton-enlace";
import { CabeceraPagina } from "@/components/ui/cabecera-pagina";
import { Tarjeta, TarjetaHeader } from "@/components/ui/tarjeta";
import {
  Tabla,
  TablaCuerpo,
  TablaCelda,
  TablaEncabezado,
  TablaCabecera,
  TablaFila,
} from "@/components/ui/tabla";
import { FilaCliqueable } from "@/components/ui/fila-cliqueable";
import { verificarSesion } from "@/lib/sesion";
import { puedeModificarContratos } from "@/lib/permisos";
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
  const puedeEditar = puedeModificarContratos(usuario);

  return (
    <>
      <CabeceraPagina
        titulo="Contratos"
        descripcion="Catastro de contratos fiscalizados por la municipalidad."
        acciones={
          puedeEditar ? (
            <BotonEnlace
              icon={<IconoMas className="h-4 w-4" />}
              href="/contratos/nuevo"
            >
              Nuevo contrato
            </BotonEnlace>
          ) : undefined
        }
      />

      <Tarjeta className="overflow-hidden fichas-lista">
        <TarjetaHeader
          title="Listado de contratos"
          description={`${contratos.length} contratos registrados`}
        />
        <Tabla fija>
          <TablaCabecera>
            <TablaFila>
              <TablaEncabezado className="w-28">Código</TablaEncabezado>
              <TablaEncabezado className="w-28">Estado</TablaEncabezado>
              <TablaEncabezado>Nombre del contrato</TablaEncabezado>
              <TablaEncabezado className="w-72">Empresa</TablaEncabezado>
              <TablaEncabezado className="w-28">Inicio</TablaEncabezado>
              <TablaEncabezado className="w-28">Término</TablaEncabezado>
            </TablaFila>
          </TablaCabecera>
          <TablaCuerpo>
            {contratos.length === 0 ? (
              <TablaFila>
                <TablaCelda
                  colSpan={6}
                  className="py-8 text-center text-sm text-ink-400"
                >
                  No hay contratos registrados. Crea el primer contrato para
                  asociarlo a las empresas fiscalizadas.
                </TablaCelda>
              </TablaFila>
            ) : (
              contratos.map((c) => (
                <FilaCliqueable
                  key={c.codigo}
                  href={`/contratos/${encodeURIComponent(c.codigo)}`}
                  label={`Abrir contrato ${c.codigo}`}
                >
                  <TablaCelda dataLabel="Código" className="ficha-completa">
                    <span className="rounded bg-ink-100 px-1.5 py-0.5 font-mono text-xs font-bold text-verde-700">
                      {c.codigo}
                    </span>
                  </TablaCelda>
                  <TablaCelda dataLabel="Estado">
                    <EtiquetaVigencia contrato={c} />
                  </TablaCelda>
                  <TablaCelda
                    title={c.nombre}
                    className="ficha-titulo truncate text-sm font-bold text-ink-800"
                  >
                    {c.nombre}
                  </TablaCelda>
                  <TablaCelda
                    dataLabel="Empresa"
                    title={`${c.empresa} (${c.rutEmpresa})`}
                    className="ficha-completa text-sm"
                  >
                    <div className="flex w-full min-w-0 flex-col gap-0.5 sm:flex-row sm:items-baseline sm:gap-2">
                      <span className="min-w-0 font-bold text-ink-800 sm:truncate">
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
                </FilaCliqueable>
              ))
            )}
          </TablaCuerpo>
        </Tabla>
      </Tarjeta>
    </>
  );
}
