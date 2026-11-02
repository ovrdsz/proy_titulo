import Image from "next/image";

export function Logo({
  size = "md",
  showName = true,
}: {
  size?: "sm" | "md" | "lg";
  showName?: boolean;
}) {
  const dims =
    size === "lg" ? "h-14" : size === "sm" ? "h-8" : "h-9";
  return (
    <div className="flex items-center gap-2.5">
      <div
        className={`relative aspect-[815/443] shrink-0 overflow-hidden rounded-lg border border-ink-200/70 bg-surface shadow-tarjeta ${dims}`}
      >
        <Image
          src="/images/logo_muni.png"
          alt="Logo Municipalidad"
          fill
          sizes="112px"
          className="object-contain p-1"
          priority
        />
      </div>
      {showName ? (
        <div className="leading-tight">
          <p className="text-[13px] font-semibold tracking-tight text-ink-900">
            Municipalidad
          </p>
          <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-verde-700">
            Fiscalización
          </p>
        </div>
      ) : null}
    </div>
  );
}
