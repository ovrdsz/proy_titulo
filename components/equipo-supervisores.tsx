import type { SupervisorEmpresa } from "@/lib/datos/tipos";

export function EquipoSupervisores({
  supervisores,
  empresaSeleccionada = true,
  contexto = "consulta",
  error,
  compacto = false,
}: {
  supervisores: SupervisorEmpresa[];
  empresaSeleccionada?: boolean;
  contexto?: "contrato" | "ticket" | "consulta";
  error?: string;
  compacto?: boolean;
}) {
  const sinEquipo = empresaSeleccionada && supervisores.length === 0;
  return (
    <div
      className={
        compacto
          ? "flex flex-wrap items-baseline gap-x-3 gap-y-1 rounded-lg border border-ink-100 bg-ink-50/50 px-3 py-2"
          : "rounded-lg border-2 border-ink-200/80 p-3"
      }
      aria-live="polite"
    >
      <p
        className={
          compacto
            ? "text-[11px] font-semibold uppercase tracking-[0.04em] text-ink-500"
            : "text-xs font-semibold text-ink-700"
        }
      >
        Supervisores activos de la empresa
      </p>
      {!empresaSeleccionada ? (
        <p className="text-xs text-ink-500">
          Selecciona una empresa para ver su equipo.
        </p>
      ) : sinEquipo ? (
        <p
          role="alert"
          className={`text-xs text-amber-800 ${compacto ? "w-full" : "mt-2"}`}
        >
          La empresa no cuenta con supervisores activos con cuenta habilitada.
          {contexto === "contrato"
            ? " Puedes registrar el contrato, pero no emitir tickets hasta habilitar un supervisor."
            : contexto === "ticket"
              ? " Puedes guardar el borrador; para emitir se requiere al menos un supervisor activo."
              : ""}
        </p>
      ) : (
        <ul
          className={`text-sm text-ink-700 ${
            compacto ? "flex flex-wrap gap-x-3 gap-y-0.5" : "mt-2 space-y-1"
          }`}
        >
          {supervisores.map((supervisor) => (
            <li key={supervisor.id}>
              {supervisor.nombre}
              {supervisor.rut ? ` (${supervisor.rut})` : ""}
            </li>
          ))}
        </ul>
      )}
      {error ? (
        <p
          role="alert"
          className={`text-xs text-red-700 ${compacto ? "w-full" : "mt-1"}`}
        >
          {error}
        </p>
      ) : null}
    </div>
  );
}
