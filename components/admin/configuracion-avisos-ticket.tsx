"use client";

import { useEffect, useState, type FormEvent } from "react";
import { ModalResultado } from "@/components/admin/modal-resultado";
import { Boton } from "@/components/ui/boton";
import { Campo, CampoTexto } from "@/components/ui/campo";

type Estado = "cargando" | "listo" | "guardando" | "error";

interface RespuestaConfiguracion {
  dias_anticipacion_ticket?: number;
  repetir_avisos_ticket?: boolean;
  frecuencia_avisos_ticket_dias?: number;
}

interface Resultado {
  variante: "exito" | "error";
  titulo: string;
  detalle: string;
}

export function ConfiguracionAvisosTicket() {
  const [dias, setDias] = useState(2);
  const [repetir, setRepetir] = useState(true);
  const [frecuencia, setFrecuencia] = useState(1);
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
        setDias(datos.dias_anticipacion_ticket ?? 2);
        setRepetir(datos.repetir_avisos_ticket !== false);
        setFrecuencia(datos.frecuencia_avisos_ticket_dias ?? 1);
        setEstado("listo");
      })
      .catch(() => {
        if (!vigente) return;
        setEstado("error");
        setError("No se pudo cargar la configuración de tickets.");
      });

    return () => {
      vigente = false;
    };
  }, []);

  async function guardar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (estado !== "listo") return;
    if (
      !Number.isInteger(dias) ||
      dias < 1 ||
      dias > 365 ||
      !Number.isInteger(frecuencia) ||
      frecuencia < 1 ||
      frecuencia > 365
    ) {
      setError("Usa valores entre 1 y 365 días.");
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
          dias_anticipacion_ticket: dias,
          repetir_avisos_ticket: repetir,
          frecuencia_avisos_ticket_dias: frecuencia,
        }),
      });
      if (!respuesta.ok) throw new Error("no guardado");
      setEstado("listo");
      setResultado({
        variante: "exito",
        titulo: "Avisos guardados",
        detalle: "La configuración de avisos de tickets se guardó correctamente.",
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
        <p className="text-sm font-bold text-ink-900">
          Avisos de vencimiento de tickets
        </p>
        <p className="mt-1 max-w-2xl text-sm text-ink-500">
          El primer aviso se envía cuando restan los días hábiles de
          anticipación indicados. Si activas la repetición, se vuelve a avisar
          cada cierta cantidad de días mientras el ticket siga pendiente de
          respuesta.
        </p>

        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <Campo
            label="Días hábiles de anticipación"
            nombre="dias_anticipacion_ticket"
            hint="Entre 1 y 365 días hábiles."
          >
            <CampoTexto
              id="dias_anticipacion_ticket"
              type="number"
              min={1}
              max={365}
              required
              value={dias}
              onChange={(evento) => setDias(Number(evento.target.value))}
            />
          </Campo>

          <div>
            <Campo
              label="Repetir cada (días)"
              nombre="frecuencia_avisos_ticket_dias"
              hint={
                repetir
                  ? "Frecuencia de los recordatorios repetidos."
                  : "Activa la repetición para usar este valor."
              }
            >
              <CampoTexto
                id="frecuencia_avisos_ticket_dias"
                type="number"
                min={1}
                max={365}
                required
                disabled={!repetir}
                value={frecuencia}
                onChange={(evento) => setFrecuencia(Number(evento.target.value))}
              />
            </Campo>
            <label className="mt-2 flex items-center gap-2 text-sm font-semibold text-ink-700">
              <input
                type="checkbox"
                checked={repetir}
                onChange={(evento) => setRepetir(evento.target.checked)}
                className="h-4 w-4 rounded border-ink-300 text-verde-600 focus:ring-verde-600"
              />
              Repetir los avisos mientras el ticket siga pendiente
            </label>
          </div>
        </div>

        {error ? (
          <p role="alert" className="mt-2 text-xs font-medium text-red-600">
            {error}
          </p>
        ) : null}

        <div className="mt-4">
          <Boton type="submit" size="sm" disabled={estado !== "listo"}>
            {estado === "guardando" ? "Guardando…" : "Guardar avisos"}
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
