"use client";

import { useEffect, useState, type FormEvent } from "react";
import { ModalResultado } from "@/components/admin/modal-resultado";
import { Boton } from "@/components/ui/boton";
import { Campo, CampoTexto } from "@/components/ui/campo";

type Estado = "cargando" | "listo" | "guardando" | "error";

interface RespuestaConfiguracion {
  dias_maximos_postergacion?: number;
}

interface Resultado {
  variante: "exito" | "error";
  titulo: string;
  detalle: string;
}

export function ConfiguracionPostergacion({
  maximoPrioridad,
}: {
  maximoPrioridad: number;
}) {
  const [dias, setDias] = useState(maximoPrioridad);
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
        setDias(datos.dias_maximos_postergacion ?? maximoPrioridad);
        setEstado("listo");
      })
      .catch(() => {
        if (!vigente) return;
        setEstado("error");
        setError("No se pudo cargar el máximo de postergación.");
      });

    return () => {
      vigente = false;
    };
  }, [maximoPrioridad]);

  async function guardar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (estado !== "listo") return;
    if (!Number.isInteger(dias) || dias < 1 || dias > maximoPrioridad) {
      setError(`Usa un plazo entre 1 y ${maximoPrioridad} días hábiles.`);
      return;
    }

    setEstado("guardando");
    setError(null);
    setResultado(null);
    try {
      const respuesta = await fetch("/api/configuracion", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dias_maximos_postergacion: dias }),
      });
      if (!respuesta.ok) throw new Error("no guardado");
      setEstado("listo");
      setResultado({
        variante: "exito",
        titulo: "Máximo de postergación guardado",
        detalle: "El nuevo tope se aplica de inmediato a los tickets.",
      });
    } catch {
      setEstado("listo");
      setResultado({
        variante: "error",
        titulo: "No se pudo guardar",
        detalle: "No se pudo guardar el máximo de postergación. Intenta nuevamente.",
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
          Postergación del plazo de tickets
        </p>
        <p className="mt-1 max-w-2xl text-sm text-ink-500">
          Cantidad máxima de días hábiles que se puede ampliar una subsanación.
          No puede superar el plazo más largo configurado en las prioridades:{" "}
          <span className="font-bold text-ink-700">
            {maximoPrioridad}{" "}
            {maximoPrioridad === 1 ? "día hábil" : "días hábiles"}
          </span>
          .
        </p>

        <div className="mt-3 max-w-xs">
          <Campo
            label="Máximo de días hábiles"
            nombre="dias_maximos_postergacion"
            hint={`Entre 1 y ${maximoPrioridad} días hábiles.`}
          >
            <CampoTexto
              id="dias_maximos_postergacion"
              type="number"
              min={1}
              max={maximoPrioridad}
              required
              value={dias}
              onChange={(evento) => setDias(Number(evento.target.value))}
            />
          </Campo>
        </div>

        {error ? (
          <p role="alert" className="mt-2 text-xs font-medium text-red-600">
            {error}
          </p>
        ) : null}

        <div className="mt-4">
          <Boton type="submit" size="sm" disabled={estado !== "listo"}>
            {estado === "guardando" ? "Guardando…" : "Guardar máximo"}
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
