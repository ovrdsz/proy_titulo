"use client";

import { useActionState, useState, type FormEvent } from "react";

import { IconoCargando } from "@/components/iconos";
import { Boton } from "@/components/ui/boton";
import { Campo, CampoTexto } from "@/components/ui/campo";
import { activarCuenta, restablecerPassword, type EstadoActivacion } from "@/lib/acciones";
import { MAX_PASSWORD } from "@/lib/limites";

const estadoInicial: EstadoActivacion = {};

const TEXTOS = {
  activar: { boton: "Crear contraseña", pendiente: "Creando contraseña…" },
  restablecer: { boton: "Guardar contraseña", pendiente: "Guardando contraseña…" },
} as const;

type ErroresCampos = { password?: string; password_confirm?: string };

export function FormularioPassword({
  uid,
  token,
  tipo = "activar",
}: {
  uid: string;
  token: string;
  tipo?: keyof typeof TEXTOS;
}) {
  const accionBase = tipo === "restablecer" ? restablecerPassword : activarCuenta;
  const [estado, accion, pendiente] = useActionState(
    accionBase.bind(null, uid, token),
    estadoInicial,
  );
  const [errores, setErrores] = useState<ErroresCampos>({});

  function limpiar(campo: keyof ErroresCampos) {
    setErrores((previos) =>
      previos[campo] ? { ...previos, [campo]: undefined } : previos,
    );
  }

  function manejarEnvio(evento: FormEvent<HTMLFormElement>) {
    const formulario = evento.currentTarget;
    const datos = new FormData(formulario);
    const password = String(datos.get("password") ?? "");
    const confirmacion = String(datos.get("password_confirm") ?? "");

    const nuevos: ErroresCampos = {
      password: !password
        ? "Ingresa una contraseña."
        : password.length < 8
          ? "Usa al menos 8 caracteres."
          : undefined,
      password_confirm: !confirmacion
        ? "Confirma tu contraseña."
        : password !== confirmacion
          ? "Las contraseñas no coinciden."
          : undefined,
    };

    setErrores(nuevos);

    const primero = nuevos.password
      ? "password"
      : nuevos.password_confirm
        ? "password_confirm"
        : null;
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
      <Campo
        label="Contraseña"
        required
        hint="Entre 8 y 128 caracteres"
        error={errores.password}
      >
        <CampoTexto
          type="password"
          name="password"
          required
          autoComplete="new-password"
          maxLength={MAX_PASSWORD}
          aria-invalid={Boolean(errores.password)}
          onChange={() => limpiar("password")}
        />
      </Campo>
      <Campo
        label="Confirmar contraseña"
        required
        error={errores.password_confirm}
      >
        <CampoTexto
          type="password"
          name="password_confirm"
          required
          autoComplete="new-password"
          maxLength={MAX_PASSWORD}
          aria-invalid={Boolean(errores.password_confirm)}
          onChange={() => limpiar("password_confirm")}
        />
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
        {pendiente ? TEXTOS[tipo].pendiente : TEXTOS[tipo].boton}
      </Boton>
    </form>
  );
}
