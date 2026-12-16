import { Logo } from "@/components/logo";
import { EnlacePrivacidad } from "@/components/layout/enlace-privacidad";
import { Tarjeta } from "@/components/ui/tarjeta";
import { FormularioLogin } from "@/components/auth/formulario-login";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const activada = params.activada === "1";
  const restablecida = params.restablecida === "1";

  return (
    <main className="relative flex min-h-dvh items-center justify-center px-4">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(1100px_480px_at_50%_0%,rgba(14,112,72,0.15),transparent_60%)] dark:bg-[radial-gradient(1100px_480px_at_50%_0%,rgba(127,90,240,0.12),transparent_60%)]" />
      <div className="relative w-full max-w-sm">
        <div className="login-entrada mb-6 flex flex-col items-center text-center">
          <Logo size="lg" showName={false} />
          <h1 className="mt-4 text-xl font-semibold tracking-tight text-ink-900">
            Fiscalización de Contratos
          </h1>
          <p className="mt-1 text-sm text-ink-500">
            Sistema de gestión de tickets · Municipalidad
          </p>
        </div>
        <Tarjeta className="login-entrada login-entrada-2 p-6">
          <FormularioLogin
            mensaje={
              activada
                ? "Tu contraseña se creó correctamente. Ya puedes ingresar."
                : restablecida
                  ? "Tu contraseña se actualizó correctamente. Ya puedes ingresar."
                  : undefined
            }
          />
        </Tarjeta>
        <div className="login-entrada login-entrada-3 mt-6 text-center text-xs text-ink-500">
          <p>Departamento de Fiscalización · Ilustre Municipalidad</p>
          <EnlacePrivacidad className="mt-1 inline-block" />
        </div>
      </div>
    </main>
  );
}
