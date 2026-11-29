import type { IndicadorMensual, SegmentoDistribucion } from "@/lib/datos";

export function GraficoBarras({ datos }: { datos: IndicadorMensual[] }) {
  const max = Math.max(...datos.map((d) => d.valor), 1);
  const sinDatos = datos.every((d) => d.valor === 0);
  if (sinDatos) {
    return (
      <div className="flex min-h-40 flex-1 items-center justify-center rounded-lg border border-dashed border-ink-200 bg-ink-50/40 px-4 text-center">
        <p className="text-xs text-ink-500">
          No hay tickets creados en los últimos meses del periodo consultado.
        </p>
      </div>
    );
  }
  return (
    <div className="flex min-h-40 flex-1 items-stretch justify-between gap-1 sm:gap-3">
      {datos.map((d, i) => (
        <div
          key={`${d.mes}-${i}`}
          className="flex min-w-0 flex-1 flex-col items-center justify-end gap-1.5"
        >
          {/* Los meses en cero no muestran número: queda solo la línea base. */}
          <span className="flex h-4 items-end text-xs font-medium tabular-nums text-ink-400">
            {d.valor > 0 ? d.valor : null}
          </span>
          <div
            className={`w-full max-w-9 rounded-[4px] transition-colors ${
              d.valor === 0
                ? "h-px bg-ink-200"
                : i === datos.length - 1
                  ? "bg-verde"
                  : "bg-verde-100 dark:bg-verde-200"
            }`}
            style={
              d.valor === 0 ? undefined : { height: `${(d.valor / max) * 75}%` }
            }
          />
          <span className="text-[10px] font-medium uppercase tracking-wide text-ink-400 sm:text-xs">
            {d.mes}
          </span>
        </div>
      ))}
    </div>
  );
}

export function BarraDistribucion({
  segmentos,
}: {
  segmentos: SegmentoDistribucion[];
}) {
  const total = segmentos.reduce((acc, s) => acc + s.valor, 0) || 1;
  return (
    <div>
      <div className="flex h-3 w-full overflow-hidden rounded-full">
        {segmentos.map((s) => (
          <div
            key={s.label}
            className={s.color}
            style={{ width: `${(s.valor / total) * 100}%` }}
          />
        ))}
      </div>
      <ul className="mt-4 grid grid-cols-1 gap-x-6 gap-y-2 sm:grid-cols-2">
        {segmentos.map((s) => (
          <li
            key={s.label}
            className="flex items-center justify-between gap-2 text-xs"
          >
            <span className="flex min-w-0 items-center gap-2 text-ink-600">
              <span className={`h-2 w-2 shrink-0 rounded-sm ${s.color}`} />
              <span className="truncate">{s.label}</span>
            </span>
            <span className="font-medium tabular-nums text-ink-900">
              {s.valor}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
