"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { IconoMas } from "@/components/iconos";
import { Boton } from "@/components/ui/boton";
import { BotonEnlace } from "@/components/ui/boton-enlace";
import { Campo, CampoTexto } from "@/components/ui/campo";
import { Selector } from "@/components/ui/selector";
import { Tarjeta, TarjetaBody, TarjetaHeader } from "@/components/ui/tarjeta";
import {
  CLAVES_ORDEN,
  construirCuerpoOrdenCompra,
  mapearErroresBackend,
  validarOrdenCompra,
  type DatosOrdenCompra,
  type ErroresFormulario,
} from "@/lib/contratos";
import type { Contrato } from "@/lib/datos/tipos";
import { mensajeParaEstado } from "@/lib/errores-envio";
import { MAX_CODIGO_ORDEN } from "@/lib/limites";

const CONTEXTO = {
  registro: "la orden de compra",
  permiso: "administrar órdenes de compra",
};

export function FormularioOrdenCompra({
  contratos,
  contratoSeleccionado,
}: {
  contratos: Contrato[];
  contratoSeleccionado: string;
}) {
  const router = useRouter();
  const [contrato, setContrato] = useState(contratoSeleccionado);
  const [datos, setDatos] = useState<DatosOrdenCompra>({
    codigo: "",
    monto: "",
    fecha: "",
  });
  const [errores, setErrores] = useState<ErroresFormulario>({});
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  function actualizar(campo: keyof DatosOrdenCompra, valor: string) {
    setDatos((previos) => ({ ...previos, [campo]: valor }));
    setErrores((previos) => {
      if (!previos[campo]) return previos;
      const siguientes = { ...previos };
      delete siguientes[campo];
      return siguientes;
    });
  }

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setErrorGeneral(null);

    const validacion = validarOrdenCompra(datos);
    setErrores(validacion);
    if (Object.keys(validacion).length > 0) return;

    setEnviando(true);
    try {
      const respuesta = await fetch(
        `/api/contratos/${encodeURIComponent(contrato)}/ordenes-compra`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(construirCuerpoOrdenCompra(datos)),
        },
      );
      const cuerpo = await respuesta.json().catch(() => null);

      if (!respuesta.ok) {
        const mapeados = mapearErroresBackend(cuerpo, CLAVES_ORDEN);
        setErrores(mapeados);
        if (!mapeados.general) {
          setErrorGeneral(mensajeParaEstado(respuesta.status, cuerpo, CONTEXTO));
        }
        return;
      }

      router.push(
        `/contratos/${encodeURIComponent(contrato)}?seccion=ordenes`,
      );
      router.refresh();
    } catch {
      setErrorGeneral("No se pudo conectar con el servidor. Revisa tu conexión.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <form onSubmit={enviar} className="max-w-4xl">
      <Tarjeta>
        <TarjetaHeader
          title="Datos de la orden de compra"
          description="Cada contrato puede tener asociadas una o múltiples órdenes de compra"
        />
        <TarjetaBody>
          {errorGeneral ? (
            <p
              role="alert"
              className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-700"
            >
              {errorGeneral}
            </p>
          ) : null}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Campo label="Contrato asociado" required>
              <Selector
                name="contrato"
                value={contrato}
                onChange={(e) => setContrato(e.target.value)}
              >
                {contratos.map((c) => (
                  <option key={c.codigo} value={c.codigo}>
                    {c.codigo} · {c.nombre}
                  </option>
                ))}
              </Selector>
            </Campo>
            <Campo
              label="Código de la orden de compra"
              required
              error={errores.codigo}
            >
              <CampoTexto
                name="codigo"
                className="font-mono text-sm"
                placeholder="OC-4500124101"
                maxLength={MAX_CODIGO_ORDEN}
                value={datos.codigo}
                onChange={(e) => actualizar("codigo", e.target.value)}
              />
            </Campo>
            <Campo label="Monto" required error={errores.monto} hint="En pesos">
              <CampoTexto
                name="monto"
                type="number"
                min={1}
                step={1}
                className="tabular-nums"
                placeholder="45800000"
                value={datos.monto}
                onChange={(e) => actualizar("monto", e.target.value)}
              />
            </Campo>
            <Campo
              label="Fecha de la orden de compra"
              required
              error={errores.fecha}
            >
              <CampoTexto
                name="fecha"
                type="date"
                value={datos.fecha}
                onChange={(e) => actualizar("fecha", e.target.value)}
              />
            </Campo>
          </div>
        </TarjetaBody>
      </Tarjeta>

      <div className="mt-6 flex flex-col items-stretch gap-3 border-t border-ink-200/60 pt-5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-end">
        <BotonEnlace
          variant="ghost"
          href={`/contratos/${encodeURIComponent(contrato)}?seccion=ordenes`}
        >
          Cancelar
        </BotonEnlace>
        <Boton
          type="submit"
          disabled={enviando}
          icon={<IconoMas className="h-4 w-4" />}
        >
          {enviando ? "Creando…" : "Crear orden"}
        </Boton>
      </div>
    </form>
  );
}
