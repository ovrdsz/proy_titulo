import { parsearCoordenadas } from "@/lib/ubicacion";
import { IconoCamara, IconoUbicacion } from "./iconos";

export function MapaReferencial({ coords }: { coords?: string }) {
  const punto = parsearCoordenadas(coords);
  const clave = process.env.NEXT_PUBLIC_GOOGLE_MAPS_EMBED_KEY;

  if (clave && punto) {
    const q = `${punto.latitud},${punto.longitud}`;
    return (
      <div className="relative overflow-hidden rounded-lg border border-ink-200/70">
        <iframe
          title="Mapa de la ubicación del ticket"
          src={`https://www.google.com/maps/embed/v1/place?key=${clave}&q=${q}&zoom=17&language=es`}
          className="h-44 w-full border-0"
          loading="lazy"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
        />
      </div>
    );
  }

  if (!coords) {
    return (
      <div className="flex h-44 w-full flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed border-ink-200 bg-ink-50/40 px-4 text-center">
        <IconoUbicacion className="h-4 w-4 text-ink-400" />
        <p className="text-[12px] font-medium text-ink-500">
          Sin coordenadas registradas
        </p>
      </div>
    );
  }
  return (
    <div className="relative overflow-hidden rounded-lg border border-ink-200/70">
      <svg viewBox="0 0 400 200" className="h-44 w-full">
        <rect width="400" height="200" fill="var(--color-ink-100)" />
        <g fill="var(--color-ink-200)">
          <rect x="0" y="0" width="150" height="70" rx="4" />
          <rect x="0" y="90" width="150" height="110" rx="4" />
          <rect x="170" y="0" width="230" height="70" rx="4" />
          <rect x="170" y="90" width="230" height="110" rx="4" />
        </g>
        <g stroke="var(--color-paper)" strokeWidth="10">
          <line x1="0" y1="80" x2="400" y2="80" />
          <line x1="160" y1="0" x2="160" y2="200" />
        </g>
        <g stroke="var(--color-ink-300)" strokeWidth="1.5" strokeDasharray="5 5">
          <line x1="160" y1="85" x2="160" y2="195" />
        </g>
        <rect
          x="178"
          y="98"
          width="60"
          height="40"
          rx="4"
          fill="var(--color-verde-100)"
        />
        <path
          d="M0 150 Q 60 140 120 155 T 250 150"
          stroke="var(--color-azul-100)"
          strokeWidth="12"
          fill="none"
          opacity="0.8"
        />
        <g transform="translate(285 110)">
          <circle r="14" fill="var(--color-verde-500)" opacity="0.15" />
          <circle
            r="7"
            fill="var(--color-verde-600)"
            stroke="var(--color-surface)"
            strokeWidth="2"
          />
        </g>
      </svg>
      <div className="absolute left-2 top-2 rounded-md bg-surface/90 px-2 py-1 text-[10px] font-medium tabular-nums text-ink-700 shadow-sm">
        {coords}
      </div>
      <span className="absolute bottom-2 right-2 rounded bg-surface/90 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-ink-400">
        Vista referencial
      </span>
    </div>
  );
}

export function FotoSimulada({ nombre }: { nombre: string }) {
  return (
    <div className="flex h-20 w-28 flex-col items-center justify-center gap-1 rounded-lg border border-ink-200/70 bg-ink-50 text-ink-400">
      <IconoCamara className="h-4 w-4" />
      <span className="text-[10px] tabular-nums">{nombre}</span>
    </div>
  );
}
