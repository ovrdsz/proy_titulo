"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { IconoMas } from "@/components/iconos";
import { Boton } from "@/components/ui/boton";
import { BotonEnlace } from "@/components/ui/boton-enlace";
import { Campo, CampoTexto, Selector } from "@/components/ui/campo";
import { Tarjeta, TarjetaBody, TarjetaHeader } from "@/components/ui/tarjeta";
import {
  CLAVES_CONTRATO,
  construirCuerpoContrato,
  mapearErroresBackend,
  validarContrato,
  type DatosContrato,
  type EmpresaDTO,
  type ErroresFormulario,
} from "@/lib/contratos";
import { mensajeParaEstado } from "@/lib/errores-envio";

const CONTEXTO = {
  registro: "el contrato",
  permiso: "administrar contratos",
};

export function FormularioContrato({ empresas }: { empresas: EmpresaDTO[] }) {
  const router = useRouter();
  const [datos, setDatos] = useState<DatosContrato>({
    codigo: "",
    nombre: "",
    empresaRut: "",
    fechaInicio: "",
    fechaTermino: "",
    diaRespuestaTicket: "5",
  });
  const [errores, setErrores] = useState<ErroresFormulario>({});
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  function actualizar(campo: keyof DatosContrato, valor: string) {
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

    const validacion = validarContrato(datos);
    setErrores(validacion);
    if (Object.keys(validacion).length > 0) return;

    setEnviando(true);
    try {
      const respuesta = await fetch("/api/contratos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(construirCuerpoContrato(datos)),
      });
      const cuerpo = await respuesta.json().catch(() => null);

      if (!respuesta.ok) {
        const mapeados = mapearErroresBackend(cuerpo, CLAVES_CONTRATO);
        setErrores(mapeados);
        if (!mapeados.general) {
          setErrorGeneral(mensajeParaEstado(respuesta.status, cuerpo, CONTEXTO));
        }
        return;
      }

      const creado = cuerpo as { codigo?: string } | null;
      router.push(
        `/contratos?contrato=${encodeURIComponent(creado?.codigo ?? datos.codigo)}`,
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
          title="Datos del contrato"
          description="Antecedentes generales del contrato asociado a una empresa fiscalizada"
        />
        <TarjetaBody>
          {errorGeneral ? (
            <p
              role="alert"
              className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[12px] font-medium text-red-700"
            >
              {errorGeneral}
            </p>
          ) : null}
          <div className="grid gap-4 sm:grid-cols-2">
            <Campo
              label="Código"
              required
              error={errores.codigo}
              hint="Identifica el contrato en el catastro municipal"
            >
              <CampoTexto
                name="codigo"
                className="font-mono text-[13px]"
                placeholder="CT-2026-001"
                value={datos.codigo}
                onChange={(e) => actualizar("codigo", e.target.value)}
              />
            </Campo>
            <Campo label="Nombre del contrato" required error={errores.nombre}>
              <CampoTexto
                name="nombre"
                placeholder="Mejoramiento Avenida Principal, Etapa II"
                value={datos.nombre}
                onChange={(e) => actualizar("nombre", e.target.value)}
              />
            </Campo>
            <Campo label="Empresa" required error={errores.empresaRut}>
              <Selector
                name="empresa"
                value={datos.empresaRut}
                onChange={(e) => actualizar("empresaRut", e.target.value)}
              >
                <option value="">Seleccionar empresa…</option>
                {empresas.map((empresa) => (
                  <option key={empresa.rut} value={empresa.rut}>
                    {empresa.rut} · {empresa.nombre}
                  </option>
                ))}
              </Selector>
            </Campo>
            <Campo
              label="Día de respuesta a ticket"
              required
              error={errores.diaRespuestaTicket}
              hint="Plazo de referencia para responder los tickets del contrato"
            >
              <CampoTexto
                name="dia_respuesta_ticket"
                type="number"
                min={1}
                max={365}
                className="tabular-nums"
                value={datos.diaRespuestaTicket}
                onChange={(e) =>
                  actualizar("diaRespuestaTicket", e.target.value)
                }
              />
            </Campo>
            <Campo
              label="Fecha de inicio del contrato"
              required
              error={errores.fechaInicio}
            >
              <CampoTexto
                name="fecha_inicio"
                type="date"
                value={datos.fechaInicio}
                onChange={(e) => actualizar("fechaInicio", e.target.value)}
              />
            </Campo>
            <Campo
              label="Fecha de término del contrato"
              required
              error={errores.fechaTermino}
            >
              <CampoTexto
                name="fecha_termino"
                type="date"
                value={datos.fechaTermino}
                onChange={(e) => actualizar("fechaTermino", e.target.value)}
              />
            </Campo>
          </div>
        </TarjetaBody>
      </Tarjeta>

      <div className="mt-6 flex flex-col items-stretch gap-3 border-t border-ink-200/60 pt-5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-end">
        <BotonEnlace variant="ghost" href="/contratos">
          Cancelar
        </BotonEnlace>
        <Boton
          type="submit"
          disabled={enviando}
          icon={<IconoMas className="h-4 w-4" />}
        >
          {enviando ? "Creando…" : "Crear contrato"}
        </Boton>
      </div>
    </form>
  );
}
