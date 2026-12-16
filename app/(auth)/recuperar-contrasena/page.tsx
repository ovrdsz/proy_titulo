import type { Metadata } from "next";

import { FormularioRecuperacion } from "@/components/auth/formulario-recuperacion";
import { EnlacePrivacidad } from "@/components/layout/enlace-privacidad";
import { Logo } from "@/components/logo";
import { BotonEnlace } from "@/components/ui/boton-enlace";
import { Tarjeta } from "@/components/ui/tarjeta";

export const metadata: Metadata = {
  title: "Recupera tu contraseña",
  robots: { index: false, follow: false },
};

export default function RecuperarContrasenaPage() {
  return (
    <main className="relative flex min-h-dvh items-center justify-center px-4">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(1100px_480px_at_50%_0%,rgba(14,112,72,0.15),transparent_60%)] dark:bg-[radial-gradient(1100px_480px_at_50%_0%,rgba(127,90,240,0.12),transparent_60%)]" />
      <div className="relative w-full max-w-sm">
        <div className="login-entrada mb-6 flex flex-col items-center text-center">
          <Logo size="lg" showName={false} />
          <h1 className="mt-4 text-xl font-semibold tracking-tight text-ink-900">
            Recupera tu contraseña
          </h1>
          <p className="mt-1 text-sm text-ink-500">
            Te enviaremos un enlace que vence en una hora
          </p>
        </div>

        <Tarjeta className="login-entrada login-entrada-2 p-6">
          <FormularioRecuperacion />
          <BotonEnlace
            href="/login"
            variant="secondary"
            className="mt-4 w-full"
          >
            Volver al inicio de sesión
          </BotonEnlace>
        </Tarjeta>
        <div className="login-entrada login-entrada-3 mt-6 text-center text-xs text-ink-500">
          <p>Departamento de Fiscalización · Ilustre Municipalidad</p>
          <EnlacePrivacidad className="mt-1 inline-block" />
        </div>
      </div>
    </main>
  );
}
