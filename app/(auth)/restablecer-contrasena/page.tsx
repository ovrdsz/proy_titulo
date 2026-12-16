import type { Metadata } from "next";

import { FormularioPassword } from "@/components/auth/formulario-password";
import { EnlacePrivacidad } from "@/components/layout/enlace-privacidad";
import { Logo } from "@/components/logo";
import { IconoAlerta } from "@/components/iconos";
import { BotonEnlace } from "@/components/ui/boton-enlace";
import { Tarjeta } from "@/components/ui/tarjeta";
import { validarRecuperacion } from "@/lib/enlace-servidor";

export const metadata: Metadata = {
  title: "Nueva contraseña",
  robots: { index: false, follow: false },
};

export default async function RestablecerContrasenaPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const valor = (clave: string) => {
    const dato = params[clave];
    return typeof dato === "string" ? dato : "";
  };

  const uid = valor("uid");
  const token = valor("token");
  const enlace = uid && token ? await validarRecuperacion(uid, token) : null;

  return (
    <main className="relative flex min-h-dvh items-center justify-center px-4">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(1100px_480px_at_50%_0%,rgba(14,112,72,0.15),transparent_60%)] dark:bg-[radial-gradient(1100px_480px_at_50%_0%,rgba(127,90,240,0.12),transparent_60%)]" />
      <div className="relative w-full max-w-sm">
        <div className="login-entrada mb-6 flex flex-col items-center text-center">
          <Logo size="lg" showName={false} />
          <h1 className="mt-4 text-xl font-semibold tracking-tight text-ink-900">
            Nueva contraseña
          </h1>
          <p className="mt-1 text-sm text-ink-500">
            Sistema de gestión de tickets · Municipalidad
          </p>
        </div>

        {enlace ? (
          <>
            <Tarjeta className="login-entrada login-entrada-2 p-6">
              <p className="mb-4 text-sm leading-relaxed text-ink-600">
                Hola {enlace.nombre}, elige una nueva contraseña para ingresar a
                la plataforma.
              </p>
              <FormularioPassword uid={uid} token={token} tipo="restablecer" />
            </Tarjeta>
          </>
        ) : (
          <Tarjeta className="login-entrada login-entrada-2 p-6 text-center">
            <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-full border border-rojo-100 bg-rojo-50 text-rojo">
              <IconoAlerta className="h-5 w-5" />
            </span>
            <h2 className="mt-3 text-sm font-semibold text-ink-900">
              Enlace no disponible
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-ink-500">
              Este enlace es inválido, expiró o ya fue utilizado. Solicita uno
              nuevo.
            </p>
            <BotonEnlace
              href="/recuperar-contrasena"
              variant="secondary"
              className="mt-4 w-full"
            >
              Solicitar un nuevo enlace
            </BotonEnlace>
            <BotonEnlace href="/login" variant="secondary" className="mt-2 w-full">
              Ir al inicio de sesión
            </BotonEnlace>
          </Tarjeta>
        )}
        <div className="login-entrada login-entrada-3 mt-6 text-center text-xs text-ink-500">
          <p>Departamento de Fiscalización · Ilustre Municipalidad</p>
          <EnlacePrivacidad className="mt-1 inline-block" />
        </div>
      </div>
    </main>
  );
}
