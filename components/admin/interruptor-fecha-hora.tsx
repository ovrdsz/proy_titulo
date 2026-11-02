"use client";

import { useEffect, useState } from "react";

type Estado = "cargando" | "listo" | "guardando" | "error";

interface RespuestaConfiguracion {
  permitir_modificar_fecha?: boolean;
}

export function InterruptorFechaHora() {
  const [activo, setActivo] = useState(false);
  const [estado, setEstado] = useState<Estado>("cargando");
  const [mensaje, setMensaje] = useState<string | null>(null);

  useEffect(() => {
    let vigente = true;

    fetch("/api/configuracion")
      .then(async (respuesta) => {
        if (!respuesta.ok) throw new Error("no disponible");
        const datos = (await respuesta.json()) as RespuestaConfiguracion;
        if (!vigente) return;
        setActivo(datos.permitir_modificar_fecha === true);
        setEstado("listo");
      })
      .catch(() => {
        if (!vigente) return;
        setEstado("error");
        setMensaje("No se pudo cargar la configuración.");
      });

    return () => {
      vigente = false;
    };
  }, []);

  async function alternar() {
    if (estado !== "listo") return;

    const siguiente = !activo;
    setActivo(siguiente);
    setEstado("guardando");
    setMensaje(null);

    try {
      const respuesta = await fetch("/api/configuracion", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ permitir_modificar_fecha: siguiente }),
      });
      if (!respuesta.ok) throw new Error("no guardado");

      const datos = (await respuesta.json()) as RespuestaConfiguracion;
      setActivo(datos.permitir_modificar_fecha === true);
      setEstado("listo");
    } catch {
      setActivo(!siguiente);
      setEstado("error");
      setMensaje("No se pudo guardar el cambio. Intenta nuevamente.");
    }
  }

  const deshabilitado = estado !== "listo";

  return (
    <div className="mb-3 flex flex-wrap items-start justify-between gap-4 rounded-lg border border-ink-200/80 bg-ink-50/50 p-4">
      <div className="min-w-0">
        <p className="text-[13px] font-semibold text-ink-900">
          Modificar fecha y hora en Nuevo ticket
        </p>
        <p className="mt-1 max-w-xl text-[12px] text-ink-500">
          Permite que el administrador ajuste la fecha y hora al crear un
          ticket. El resto de los usuarios siempre registra la fecha automática
          del sistema.
        </p>
        {mensaje ? (
          <p role="alert" className="mt-2 text-[11px] font-medium text-red-600">
            {mensaje}
          </p>
        ) : null}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={activo}
        aria-label="Permitir modificar fecha y hora"
        disabled={deshabilitado}
        onClick={alternar}
        className={`relative mt-1 inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-verde-600 focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-50 ${
          activo
            ? "border-verde-700/10 bg-verde-600"
            : "border-ink-200 bg-ink-200"
        }`}
      >
        <span
          className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform ${
            activo ? "translate-x-5" : "translate-x-0.5"
          }`}
        />
      </button>
    </div>
  );
}
