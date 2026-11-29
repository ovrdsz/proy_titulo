"use client";

import Link from "next/link";
import { useActionState, useState, type FormEvent } from "react";
import { Boton } from "@/components/ui/boton";
import { Campo } from "@/components/ui/campo";
import { MAX_CORREO, MAX_PASSWORD } from "@/lib/limites";
import {
  IconoCandado,
  IconoCargando,
  IconoCorreo,
  IconoOjo,
} from "@/components/iconos";
import { login, type EstadoLogin } from "@/lib/acciones";

const estadoInicial: EstadoLogin = {};

type ErroresCampos = { correo?: string; password?: string };

const clasesInput =
  "h-10 w-full rounded-lg border border-ink-200/80 bg-surface text-sm text-ink-900 caret-verde-600 placeholder:text-ink-500 selection:bg-verde-100 selection:text-verde-900 transition-[border-color,box-shadow] duration-150 focus:border-verde-500 focus:outline-none focus:ring-2 focus:ring-verde-500/25 aria-[invalid=true]:border-red-500 aria-[invalid=true]:focus:ring-red-500/25";

const clasesIcono =
  "pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-300 transition-colors group-focus-within:text-verde-600";

function validarCorreo(valor: string) {
  if (!valor) return "Ingresa tu correo.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(valor))
    return "Ingresa un correo válido, por ejemplo nombre@empresa.cl.";
}

function validarPassword(valor: string) {
  if (!valor) return "Ingresa tu contraseña.";
}

export function FormularioLogin({ mensaje }: { mensaje?: string }) {
  const [estado, accion, pendiente] = useActionState(login, estadoInicial);
  const [ver, setVer] = useState(false);
  const [errores, setErrores] = useState<ErroresCampos>({});
  const [intento, setIntento] = useState(0);

  function limpiar(campo: keyof ErroresCampos) {
    setErrores((previos) =>
      previos[campo] ? { ...previos, [campo]: undefined } : previos,
    );
  }

  function manejarEnvio(evento: FormEvent<HTMLFormElement>) {
    const formulario = evento.currentTarget;
    const datos = new FormData(formulario);
    const nuevos: ErroresCampos = {
      correo: validarCorreo(String(datos.get("correo") ?? "").trim()),
      password: validarPassword(String(datos.get("password") ?? "")),
    };

    setErrores(nuevos);
    setIntento((n) => n + 1);

    const primero = nuevos.correo ? "correo" : nuevos.password ? "password" : null;
    if (primero) {
      evento.preventDefault();
      formulario.querySelector<HTMLInputElement>(`[name="${primero}"]`)?.focus();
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
      {mensaje ? (
        <p
          role="status"
          className="rounded-lg border border-verde-200 bg-verde-50 px-3 py-2 text-xs text-verde-800"
        >
          {mensaje}
        </p>
      ) : null}
      <Campo label="Correo" required error={errores.correo}>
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
            aria-invalid={Boolean(errores.correo)}
            onChange={() => limpiar("correo")}
            className={`${clasesInput} pl-9 pr-3`}
          />
        </div>
      </Campo>
      <Campo label="Contraseña" required error={errores.password}>
        <div className="group relative">
          <IconoCandado className={clasesIcono} />
          <input
            type={ver ? "text" : "password"}
            name="password"
            aria-label="Contraseña"
            required
            autoComplete="current-password"
            placeholder="••••••••"
            maxLength={MAX_PASSWORD}
            aria-invalid={Boolean(errores.password)}
            onChange={() => limpiar("password")}
            className={`${clasesInput} pl-9 pr-9`}
          />
          <button
            type="button"
            aria-label={ver ? "Ocultar contraseña" : "Mostrar contraseña"}
            aria-pressed={ver}
            onClick={() => setVer((v) => !v)}
            className="absolute right-1.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-ink-500 transition-colors hover:bg-ink-100 hover:text-ink-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-verde-600"
          >
            <IconoOjo className="h-4 w-4" />
          </button>
        </div>
      </Campo>
      {estado.error ? (
        <p
          key={intento}
          role="alert"
          className="login-error rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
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
        {pendiente ? "Ingresando…" : "Ingresar al sistema"}
      </Boton>
      <p className="text-center text-xs">
        <Link
          href="/recuperar-contrasena"
          className="font-medium text-verde-700 transition-colors hover:text-verde-800 hover:underline"
        >
          ¿Olvidaste tu contraseña?
        </Link>
      </p>
    </form>
  );
}
