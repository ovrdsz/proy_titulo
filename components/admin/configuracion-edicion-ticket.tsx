"use client";

import { useEffect, useState, type FormEvent } from "react";
import { ModalResultado } from "@/components/admin/modal-resultado";
import { Boton } from "@/components/ui/boton";
import { Campo, CampoTexto } from "@/components/ui/campo";

type Estado = "cargando" | "listo" | "guardando" | "error";

interface RespuestaConfiguracion {
  minutos_edicion_ticket?: number;
}

interface Resultado {
  variante: "exito" | "error";
  titulo: string;
  detalle: string;
}

export function ConfiguracionEdicionTicket() {
  const [minutos, setMinutos] = useState(30);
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
        setMinutos(datos.minutos_edicion_ticket ?? 30);
        setEstado("listo");
      })
      .catch(() => {
        if (!vigente) return;
        setEstado("error");
        setError("No se pudo cargar el plazo de edición.");
      });

    return () => {
      vigente = false;
    };
  }, []);

  async function guardar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (estado !== "listo") return;
    if (!Number.isInteger(minutos) || minutos < 1 || minutos > 30) {
      setError("Usa un plazo entre 1 y 30 minutos.");
      return;
    }

    setEstado("guardando");
    setError(null);
    setResultado(null);
    try {
      const respuesta = await fetch("/api/configuracion", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ minutos_edicion_ticket: minutos }),
      });
      if (!respuesta.ok) throw new Error("no guardado");
      setEstado("listo");
      setResultado({
        variante: "exito",
        titulo: "Plazo de edición guardado",
        detalle: "El nuevo plazo se aplica de inmediato a todos los tickets.",
      });
    } catch {
      setEstado("listo");
      setResultado({
        variante: "error",
        titulo: "No se pudo guardar",
        detalle: "No se pudo guardar el plazo de edición. Intenta nuevamente.",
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
          Plazo para editar tickets
        </p>
        <p className="mt-1 max-w-2xl text-sm text-ink-500">
          Tiempo desde la creación del ticket durante el cual su autor puede
          editar los datos. El administrador y el director no tienen esta
          restricción. Cada cambio queda registrado en la bitácora.
        </p>

        <div className="mt-3 max-w-xs">
          <Campo
            label="Plazo en minutos"
            nombre="minutos_edicion_ticket"
            hint="Entre 1 y 30 minutos."
          >
            <CampoTexto
              id="minutos_edicion_ticket"
              type="number"
              min={1}
              max={30}
              required
              value={minutos}
              onChange={(evento) => setMinutos(Number(evento.target.value))}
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
            {estado === "guardando" ? "Guardando…" : "Guardar plazo"}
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
