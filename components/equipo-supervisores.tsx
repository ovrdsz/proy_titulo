import type { SupervisorEmpresa } from "@/lib/datos/tipos";

export function EquipoSupervisores({ supervisores, empresaSeleccionada = true, contexto = "consulta", error }: {
  supervisores: SupervisorEmpresa[];
  empresaSeleccionada?: boolean;
  contexto?: "contrato" | "ticket" | "consulta";
  error?: string;
}) {
  const sinEquipo = empresaSeleccionada && supervisores.length === 0;
  return (
    <div className="rounded-lg border border-ink-200 p-3" aria-live="polite">
      <p className="text-xs font-semibold text-ink-700">Supervisores activos de la empresa</p>
      {!empresaSeleccionada ? <p className="mt-1 text-xs text-ink-500">Selecciona una empresa para ver su equipo.</p> : sinEquipo ? (
        <p role="alert" className="mt-2 text-xs text-amber-800">
          La empresa no cuenta con supervisores activos con cuenta habilitada.
          {contexto === "contrato" ? " Puedes registrar el contrato, pero no emitir tickets hasta habilitar un supervisor." : contexto === "ticket" ? " Puedes guardar el borrador; para emitir se requiere al menos un supervisor activo." : ""}
        </p>
      ) : <ul className="mt-2 space-y-1 text-sm text-ink-700">{supervisores.map((supervisor) => (
        <li key={supervisor.id}>{supervisor.nombre}{supervisor.rut ? ` (${supervisor.rut})` : ""}</li>
      ))}</ul>}
      {error ? <p role="alert" className="mt-1 text-xs text-red-700">{error}</p> : null}
    </div>
  );
}
