"use client";

import { useEffect, useState, type FormEvent } from "react";
import { ModalResultado } from "@/components/admin/modal-resultado";
import { Boton } from "@/components/ui/boton";
import { Campo, CampoTexto } from "@/components/ui/campo";

type Estado = "cargando" | "listo" | "guardando" | "error";

interface RespuestaConfiguracion {
  codigo_contrato_automatico?: boolean;
  plantilla_codigo_contrato?: string;
}

interface Resultado {
  variante: "exito" | "error";
  titulo: string;
  detalle: string;
}

const PLANTILLA_POR_DEFECTO = "CT-{YYYY}-{SEQ:3}";

function errorPlantilla(valor: string): string | null {
  if (!valor.includes("{SEQ")) return "La plantilla debe incluir {SEQ}.";
  if (/[{}]/.test(valor.replace(/\{YYYY\}|\{SEQ(?::\d+)?\}/g, ""))) {
    return "Solo se admiten {YYYY}, {SEQ} y {SEQ:n}.";
  }
  return null;
}

export function ConfiguracionCodigoContrato() {
  const [automatico, setAutomatico] = useState(false);
  const [plantilla, setPlantilla] = useState(PLANTILLA_POR_DEFECTO);
  const [estado, setEstado] = useState<Estado>("cargando");
  const [error, setError] = useState<string | null>(null);
  const [resultado, setResultado] = useState<Resultado | null>(null);

  useEffect(() => {
    let vigente = true;

    fetch("/api/configuracion")
      .then(async (respuesta) => {
        if (!respuesta.ok) throw new Error("no disponible");
        const datos = (await respuesta.json()) as RespuestaConfiguracion;
        if (!vigente) return;
        setAutomatico(datos.codigo_contrato_automatico === true);
        setPlantilla(datos.plantilla_codigo_contrato || PLANTILLA_POR_DEFECTO);
        setEstado("listo");
      })
      .catch(() => {
        if (!vigente) return;
        setEstado("error");
        setError("No se pudo cargar la configuración de códigos.");
      });

    return () => {
      vigente = false;
    };
  }, []);

  async function guardar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (estado !== "listo") return;

    const problema = errorPlantilla(plantilla);
    if (problema) {
      setError(problema);
      return;
    }

    setEstado("guardando");
    setError(null);
    setResultado(null);
    try {
      const respuesta = await fetch("/api/configuracion", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          codigo_contrato_automatico: automatico,
          plantilla_codigo_contrato: plantilla.trim(),
        }),
      });
      if (!respuesta.ok) throw new Error("no guardado");
      setPlantilla(plantilla.trim());
      setEstado("listo");
      setResultado({
        variante: "exito",
        titulo: "Configuración guardada",
        detalle:
          "Los contratos nuevos usarán la configuración de códigos actualizada.",
      });
    } catch {
      setEstado("listo");
      setResultado({
        variante: "error",
        titulo: "No se pudo guardar",
        detalle: "No se pudo guardar la configuración. Intenta nuevamente.",
      });
    }
  }

  return (
    <>
      <form
        onSubmit={guardar}
        className="mb-3 rounded-xl border-2 border-ink-200/90 bg-surface p-4 shadow-tarjeta"
      >
        <p className="text-sm font-bold text-ink-900">Código de los contratos</p>
        <p className="mt-1 max-w-2xl text-sm text-ink-500">
          Con la generación automática activa, cada contrato nuevo recibe el
          código según la plantilla. Si está desactivada, el código se ingresa
          manualmente al crear el contrato. Los contratos existentes conservan
          su código.
        </p>

        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <Campo
            label="Plantilla"
            nombre="plantilla_codigo_contrato"
            hint="Usa {YYYY} para el año y {SEQ} para el correlativo. Ej: CT-{YYYY}-{SEQ:3} → CT-2026-001."
          >
            <CampoTexto
              id="plantilla_codigo_contrato"
              className="font-mono text-sm"
              maxLength={50}
              required
              value={plantilla}
              onChange={(evento) => setPlantilla(evento.target.value)}
            />
          </Campo>

          <div>
            <label className="mt-7 flex items-center gap-2 text-sm font-semibold text-ink-700">
              <input
                type="checkbox"
                checked={automatico}
                onChange={(evento) => setAutomatico(evento.target.checked)}
                className="h-4 w-4 rounded border-ink-300 text-verde-600 focus:ring-verde-600"
              />
              Generar el código automáticamente
            </label>
            <p className="mt-1 text-xs text-ink-400">
              Solo los administradores pueden cambiar esta opción. Aplica a los
              contratos creados desde ahora.
            </p>
          </div>
        </div>

        {error ? (
          <p role="alert" className="mt-2 text-xs font-medium text-red-600">
            {error}
          </p>
        ) : null}

        <div className="mt-4">
          <Boton type="submit" size="sm" disabled={estado !== "listo"}>
            {estado === "guardando" ? "Guardando…" : "Guardar código de contratos"}
          </Boton>
        </div>
      </form>

      {resultado ? (
        <ModalResultado
          variante={resultado.variante}
          titulo={resultado.titulo}
          detalle={resultado.detalle}
          autoCerrar={resultado.variante === "exito" ? 2_200 : 0}
          onCerrar={() => setResultado(null)}
        />
      ) : null}
    </>
  );
}
