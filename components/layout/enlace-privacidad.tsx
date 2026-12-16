import Link from "next/link";

export function EnlacePrivacidad({ className = "" }: { className?: string }) {
  return (
    <Link
      href="/privacidad"
      className={`rounded-sm text-[11px] text-ink-400 underline-offset-2 transition-colors hover:text-ink-600 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-verde-600 focus-visible:ring-offset-2 focus-visible:ring-offset-background ${className}`}
    >
      Privacidad y protección de datos
    </Link>
  );
}
