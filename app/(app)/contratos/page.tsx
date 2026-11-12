import Link from "next/link";
import { redirect } from "next/navigation";
import { EtiquetaVigencia } from "@/components/contratos/etiqueta-vigencia";
import { IconoFlechaDerecha, IconoMas } from "@/components/iconos";
import { BotonEnlace } from "@/components/ui/boton-enlace";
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
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-[13px] text-ink-500">
          Catastro de contratos fiscalizados por la municipalidad.
        </p>
        <BotonEnlace
          icon={<IconoMas className="h-4 w-4" />}
          href="/contratos/nuevo"
        >
          Nuevo contrato
        </BotonEnlace>
      </div>

      {contratos.length === 0 ? (
        <Tarjeta className="p-6">
          <p className="text-[13px] font-semibold text-ink-900">
            No hay contratos registrados
          </p>
          <p className="mt-1 text-[12px] text-ink-500">
            Crea el primer contrato para asociarlo a las empresas fiscalizadas.
          </p>
        </Tarjeta>
      ) : (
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
                  <TablaEncabezado>Inicio</TablaEncabezado>
                  <TablaEncabezado>Término</TablaEncabezado>
                  <TablaEncabezado className="w-8">
                    <span className="sr-only">Acciones</span>
                  </TablaEncabezado>
                </TablaFila>
              </TablaCabecera>
              <TablaCuerpo>
                {contratos.map((c) => (
                  <TablaFila key={c.codigo}>
                    <TablaCelda>
                      <Link
                        href={`/contratos/${encodeURIComponent(c.codigo)}`}
                        className="font-mono text-[12px] font-medium text-verde-700 transition-colors hover:text-verde-800 hover:underline"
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
                        <p className="font-mono text-[11px] text-ink-400">
                          {c.rutEmpresa}
                        </p>
                      </div>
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
                ))}
              </TablaCuerpo>
            </Tabla>
          </TarjetaBody>
        </Tarjeta>
      )}
    </>
  );
}
