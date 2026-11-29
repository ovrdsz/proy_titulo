"use client";

import { useActionState, useState, type FormEvent } from "react";

import { IconoCargando, IconoCorreo } from "@/components/iconos";
import { Boton } from "@/components/ui/boton";
import { Campo } from "@/components/ui/campo";
import { solicitarRecuperacion, type EstadoRecuperacion } from "@/lib/acciones";
import { MAX_CORREO } from "@/lib/limites";

const estadoInicial: EstadoRecuperacion = {};

const clasesInput =
  "h-10 w-full rounded-lg border border-ink-200/80 bg-surface text-sm text-ink-900 caret-verde-600 placeholder:text-ink-500 selection:bg-verde-100 selection:text-verde-900 transition-[border-color,box-shadow] duration-150 focus:border-verde-500 focus:outline-none focus:ring-2 focus:ring-verde-500/25 aria-[invalid=true]:border-red-500 aria-[invalid=true]:focus:ring-red-500/25";

const clasesIcono =
  "pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-300 transition-colors group-focus-within:text-verde-600";

function validarCorreo(valor: string) {
  if (!valor) return "Ingresa tu correo.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(valor))
    return "Ingresa un correo válido, por ejemplo nombre@empresa.cl.";
}

export function FormularioRecuperacion() {
  const [estado, accion, pendiente] = useActionState(
    solicitarRecuperacion,
    estadoInicial,
  );
  const [errorCorreo, setErrorCorreo] = useState<string>();

  function manejarEnvio(evento: FormEvent<HTMLFormElement>) {
    const formulario = evento.currentTarget;
    const correo = String(new FormData(formulario).get("correo") ?? "").trim();
    const error = validarCorreo(correo);

    setErrorCorreo(error);
    if (error) {
      evento.preventDefault();
      formulario.querySelector<HTMLInputElement>('[name="correo"]')?.focus();
    }
  }

  return (
    <form
      action={accion}
      onSubmit={manejarEnvio}
      noValidate
      aria-busy={pendiente}
      className="space-y-4"
    >
      {estado.mensaje ? (
        <p
          role="status"
          className="rounded-lg border border-verde-200 bg-verde-50 px-3 py-2 text-xs leading-relaxed text-verde-800"
        >
          {estado.mensaje}
        </p>
      ) : null}
      <Campo label="Correo" required error={errorCorreo}>
        <div className="group relative">
          <IconoCorreo className={clasesIcono} />
          <input
            type="email"
            name="correo"
            aria-label="Correo"
            required
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            maxLength={MAX_CORREO}
            placeholder="supervisor@empresa.cl"
            aria-invalid={Boolean(errorCorreo)}
            onChange={() => setErrorCorreo(undefined)}
            className={`${clasesInput} pl-9 pr-3`}
          />
        </div>
      </Campo>
      {estado.error ? (
        <p
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
        >
          {estado.error}
        </p>
      ) : null}
      <Boton
        type="submit"
        className="w-full"
        disabled={pendiente}
        icon={
          pendiente ? (
            <IconoCargando className="h-4 w-4 animate-spin" />
          ) : undefined
        }
      >
        {pendiente ? "Enviando…" : "Enviar enlace"}
      </Boton>
    </form>
  );
}
