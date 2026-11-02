import type {
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from "react";
import { IconoFlechaAbajo } from "../iconos";

const controlBase =
  "w-full min-h-10 rounded-lg border border-ink-200/80 bg-surface text-sm text-ink-900 placeholder:text-ink-500 transition-colors focus:border-verde-500 focus:outline-none focus:ring-2 focus:ring-verde-500/25";

export function Campo({
  label,
  required,
  hint,
  error,
  nombre,
  children,
}: {
  label: string;
  required?: boolean;
  hint?: string;
  error?: string;
  nombre?: string;
  children: ReactNode;
}) {
  return (
    <label className="block" data-campo={nombre}>
      <span className="mb-1.5 flex items-center gap-1 text-[11px] font-medium uppercase tracking-[0.08em] text-ink-500">
        {label}
        {required ? (
          <>
            <span aria-hidden="true" className="text-red-500">
              *
            </span>
            <span className="sr-only">(obligatorio)</span>
          </>
        ) : null}
      </span>
      {children}
      {error ? (
        <span
          role="alert"
          className="mt-1 block text-[11px] font-medium text-red-600"
        >
          {error}
        </span>
      ) : hint ? (
        <span className="mt-1 block text-[11px] text-ink-400">{hint}</span>
      ) : null}
    </label>
  );
}

export function CampoTexto(props: InputHTMLAttributes<HTMLInputElement>) {
  const { className = "", ...rest } = props;
  return <input className={`px-3 ${controlBase} ${className}`} {...rest} />;
}

export function CampoTextoArea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const { className = "", ...rest } = props;
  return (
    <textarea
      className={`min-h-28 px-3 py-2 leading-relaxed ${controlBase} ${className}`}
      {...rest}
    />
  );
}

export function Selector(props: SelectHTMLAttributes<HTMLSelectElement>) {
  const { className = "", children, ...rest } = props;
  return (
    <div className="relative">
      <select
        className={`w-full appearance-none pl-3 pr-8 ${controlBase} ${className}`}
        {...rest}
      >
        {children}
      </select>
      <IconoFlechaAbajo className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-400" />
    </div>
  );
}
