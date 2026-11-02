import { Logo } from "@/components/logo";
import { BotonEnlace } from "@/components/ui/boton-enlace";

export default function NoEncontrado() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 px-6 text-center">
      <Logo size="md" />
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-400">
          Error 404
        </p>
        <h1 className="mt-1 text-xl font-semibold tracking-tight text-ink-900">
          No encontramos esta página
        </h1>
        <p className="mt-1 max-w-sm text-[13px] leading-relaxed text-ink-500">
          El enlace puede estar incompleto o el contenido ya no existe.
        </p>
      </div>
      <BotonEnlace href="/dashboard">Volver al inicio</BotonEnlace>
    </main>
  );
}
