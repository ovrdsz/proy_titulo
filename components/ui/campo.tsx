import type {
  InputHTMLAttributes,
  ReactNode,
  TextareaHTMLAttributes,
} from "react";

const controlBase =
  "w-full min-h-10 rounded-lg border border-ink-200/80 bg-surface text-sm text-ink-900 placeholder:text-ink-500 transition-colors focus:border-verde-500 focus:outline-none focus:ring-2 focus:ring-verde-500/25 read-only:border-ink-200/80 read-only:bg-ink-50 read-only:text-ink-600";

export function Campo({
  label,
  required,
  hint,
  error,
  nombre,
  grupo,
  children,
}: {
  label: string;
  required?: boolean;
  hint?: string;
  error?: string;
  nombre?: string;
  grupo?: boolean;
  children: ReactNode;
}) {
  const contenido = (
    <>
      <span className="mb-1.5 flex items-center gap-1 text-xs font-medium uppercase tracking-[0.08em] text-ink-500">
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
          className="mt-1 block text-xs font-medium text-red-600"
        >
          {error}
        </span>
      ) : hint ? (
        <span className="mt-1 block text-xs text-ink-400">{hint}</span>
      ) : null}
    </>
  );

  // Un <label> solo puede etiquetar un control: con varios checkboxes, cada
  // clic dentro del label activaría el primero. Para grupos se usa aria-label.
  if (grupo) {
    return (
      <div role="group" aria-label={label} className="block" data-campo={nombre}>
        {contenido}
      </div>
    );
  }

  return (
    <label className="block" data-campo={nombre}>
      {contenido}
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
      className={`min-h-28 resize-none px-3 py-2 leading-relaxed ${controlBase} ${className}`}
      {...rest}
    />
  );
}

