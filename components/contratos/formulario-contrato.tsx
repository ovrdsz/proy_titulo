"use client";

import { EquipoSupervisores } from "@/components/equipo-supervisores";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { IconoAlerta, IconoMas } from "@/components/iconos";
import { Boton } from "@/components/ui/boton";
import { BotonEnlace } from "@/components/ui/boton-enlace";
import { Campo, CampoTexto } from "@/components/ui/campo";
import { Selector } from "@/components/ui/selector";
import { Tarjeta, TarjetaBody, TarjetaHeader } from "@/components/ui/tarjeta";
import type { Contrato } from "@/lib/datos/tipos";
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
import {
  MAX_CODIGO_CONTRATO,
  MAX_ID_LICITACION,
  MAX_NOMBRE_CONTRATO,
} from "@/lib/limites";

interface SupervisorOpcion {
  id: number;
  nombre: string;
  rut: string | null;
  empresa_rut: string;
}

const CONTEXTO = {
  registro: "el contrato",
  permiso: "administrar contratos",
};

export function FormularioContrato({
  empresas,
  supervisores = [],
  contratosExistentes = [],
  codigoAutomatico = false,
  codigoPlantilla = "",
}: {
  empresas: EmpresaDTO[];
  supervisores?: SupervisorOpcion[];
  contratosExistentes?: Contrato[];
  codigoAutomatico?: boolean;
  codigoPlantilla?: string;
}) {
  const router = useRouter();
  const [datos, setDatos] = useState<DatosContrato>({
    codigo: "",
    idLicitacion: "",
    nombre: "",
    empresaRut: "",
    fechaInicio: "",
    fechaTermino: "",
    montoActual: "",
    diaRespuestaTicket: "5",
  });
  const [errores, setErrores] = useState<ErroresFormulario>({});
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const contratoVigente = datos.empresaRut
    ? contratosExistentes.find(
        (c) => c.rutEmpresa === datos.empresaRut && (c.vigente || c.pendiente),
      )
    : undefined;

  const supervisoresDisponibles = datos.empresaRut
    ? supervisores.filter((s) => s.empresa_rut === datos.empresaRut)
    : [];

  function actualizar(campo: keyof DatosContrato, valor: string) {
    setDatos((previos) => ({ ...previos, [campo]: valor }));
    setErrores((previos) => {
      if (!previos[campo]) return previos;
      const siguientes = { ...previos };
      delete siguientes[campo];
      return siguientes;
    });
  }

  function cambiarEmpresa(rut: string) {
    setDatos((previos) => ({
      ...previos,
      empresaRut: rut,
    }));
    setErrores((previos) => {
      const siguientes = { ...previos };
      delete siguientes.empresaRut;
      return siguientes;
    });
  }

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setErrorGeneral(null);

    if (contratoVigente) {
      setErrorGeneral(
        `La empresa ya tiene un contrato sin finalizar (${contratoVigente.codigo}). Registra el siguiente cuando el anterior haya finalizado.`,
      );
      return;
    }

    const validacion = validarContrato(datos, codigoAutomatico);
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
        `/contratos/${encodeURIComponent(creado?.codigo ?? datos.codigo)}`,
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
              className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-700"
            >
              {errorGeneral}
            </p>
          ) : null}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {codigoAutomatico ? (
              <Campo
                label="Código"
                hint={`Se generará automáticamente con el formato ${codigoPlantilla}.`}
              >
                <CampoTexto
                  name="codigo"
                  className="font-mono text-sm"
                  value="Automático"
                  readOnly
                />
              </Campo>
            ) : (
              <Campo
                label="Código"
                required
                error={errores.codigo}
                hint="Identifica el contrato en el catastro municipal"
              >
                <CampoTexto
                  name="codigo"
                  className="font-mono text-sm"
                  placeholder="CT-2026-001"
                  maxLength={MAX_CODIGO_CONTRATO}
                  value={datos.codigo}
                  onChange={(e) => actualizar("codigo", e.target.value)}
                />
              </Campo>
            )}
            <Campo label="Nombre del contrato" required error={errores.nombre}>
              <CampoTexto
                name="nombre"
                placeholder="Mejoramiento Avenida Principal, Etapa II"
                maxLength={MAX_NOMBRE_CONTRATO}
                value={datos.nombre}
                onChange={(e) => actualizar("nombre", e.target.value)}
              />
            </Campo>
            <Campo
              label="ID de licitación"
              error={errores.idLicitacion}
              hint="Identificador de la licitación en Mercado Público u otro registro"
            >
              <CampoTexto
                name="id_licitacion"
                className="font-mono text-sm"
                placeholder="1050-12-LR26"
                maxLength={MAX_ID_LICITACION}
                value={datos.idLicitacion}
                onChange={(e) => actualizar("idLicitacion", e.target.value)}
              />
            </Campo>
            <Campo
              label="Monto actualizado"
              error={errores.montoActual}
              hint="En pesos. Se puede actualizar luego por reajuste de IPC o modificaciones."
            >
              <CampoTexto
                name="monto_actual"
                type="number"
                min={0}
                step={1}
                className="tabular-nums"
                placeholder="45800000"
                value={datos.montoActual}
                onChange={(e) => actualizar("montoActual", e.target.value)}
              />
            </Campo>
            <Campo label="Empresa" required error={errores.empresaRut}>
              <Selector
                name="empresa"
                value={datos.empresaRut}
                onChange={(e) => cambiarEmpresa(e.target.value)}
              >
                <option value="">Seleccionar empresa…</option>
                {empresas.map((empresa) => (
                  <option key={empresa.rut} value={empresa.rut}>
                    {empresa.rut} · {empresa.nombre}
                  </option>
                ))}
              </Selector>
            </Campo>
            <EquipoSupervisores supervisores={supervisoresDisponibles} empresaSeleccionada={Boolean(datos.empresaRut)} contexto="contrato" />

            {contratoVigente ? (
              <div
                role="alert"
                className="col-span-full rounded-lg border border-amber-300 bg-amber-50 p-3.5 text-sm text-amber-900"
              >
                <div className="flex items-start gap-2">
                  <IconoAlerta className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                  <div>
                    <p className="font-semibold text-amber-950">
                      Empresa con contrato sin finalizar ({contratoVigente.codigo})
                    </p>
                    <p className="mt-0.5 leading-relaxed">
                      La empresa seleccionada ya tiene registrado el contrato{" "}
                      <strong>{contratoVigente.nombre}</strong> (término: {contratoVigente.fechaTermino}).
                      No es posible registrar otro contrato hasta que este haya finalizado, aunque el nuevo tenga una fecha de inicio futura.
                    </p>
                  </div>
                </div>
              </div>
            ) : null}
            <Campo
              label="Plazo referencial de respuesta (días hábiles)"
              required
              error={errores.diaRespuestaTicket}
              hint="Dato informativo. El vencimiento de cada ticket se calcula desde su prioridad."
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
          disabled={enviando || Boolean(contratoVigente)}
          icon={<IconoMas className="h-4 w-4" />}
        >
          {enviando ? "Creando…" : "Crear contrato"}
        </Boton>
      </div>
    </form>
  );
}
