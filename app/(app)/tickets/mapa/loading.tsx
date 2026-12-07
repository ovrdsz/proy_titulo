export default function Loading() {
  return (
    <div className="-mx-4 -my-4 grid h-[calc(100dvh-3.5rem)] place-items-center sm:-mx-6 sm:-my-6 lg:-mx-8">
      <p className="rounded-full border border-ink-200/70 bg-surface px-3 py-1.5 text-xs font-medium text-ink-500 shadow-panel">
        Cargando mapa…
      </p>
    </div>
  );
}
