type Tamano = "md" | "lg";
type Variante = "exito" | "error";

const TAMANOS: Record<Tamano, { circulo: string; icono: string }> = {
  md: { circulo: "h-14 w-14", icono: "h-7 w-7" },
  lg: { circulo: "h-16 w-16", icono: "h-8 w-8" },
};

/* Insignia de resultado: un círculo que crece con un pequeño rebote y un
 * trazo que se dibuja (tick en verde o cruz en rojo). Se usa al crear un
 * ticket, al confirmar una acción sobre un ticket y al borrar un registro. */
export function InsigniaExito({
  tamano = "md",
  variante = "exito",
  className = "",
}: {
  tamano?: Tamano;
  variante?: Variante;
  className?: string;
}) {
  const clases = TAMANOS[tamano];
  const error = variante === "error";

  return (
    <span
      className={`insignia-exito inline-flex shrink-0 items-center justify-center rounded-full ${
        error ? "bg-red-50 text-red-600" : "bg-verde-50 text-verde"
      } ${clases.circulo} ${className}`}
    >
      <svg
        className={clases.icono}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        {error ? (
          <>
            <path
              className="insignia-exito-trazo"
              pathLength={1}
              d="M18 6 6 18"
            />
            <path
              className="insignia-exito-trazo"
              pathLength={1}
              d="m6 6 12 12"
            />
          </>
        ) : (
          <path
            className="insignia-exito-trazo"
            pathLength={1}
            d="M20 6 9 17l-5-5"
          />
        )}
      </svg>
    </span>
  );
}
