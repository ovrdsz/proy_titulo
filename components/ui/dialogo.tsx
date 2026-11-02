"use client";

import { useEffect, useRef, type ReactNode } from "react";

/* Diálogo modal sobre `<dialog>` nativo: la capa superior, el fondo inerte, el
 * ciclo de Tab, el foco inicial y Escape los resuelve el navegador. El
 * primitivo solo agrega el cierre por Escape/overlay con las reglas del
 * consumidor y la devolución del foco al disparador al desmontarse. */
export function Dialogo({
  etiqueta,
  saliendo = false,
  onCerrar,
  onSalida,
  className = "",
  children,
}: {
  etiqueta: string;
  saliendo?: boolean;
  onCerrar: () => void;
  onSalida?: () => void;
  className?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialogo = ref.current;
    if (!dialogo) return;

    const disparador = document.activeElement;
    dialogo.showModal();
    return () => {
      dialogo.close();
      // El disparador puede haber desaparecido (por ejemplo, al confirmar una
      // acción que cambia el estado del ticket).
      if (disparador instanceof HTMLElement && disparador.isConnected) {
        disparador.focus();
      }
    };
  }, []);

  // El fondo se anima en el propio `<dialog>`, no en el consumidor: así su
  // `animationend` de salida llega con `target` en este elemento y el
  // desmontaje ocurre al terminar la animación, no con el respaldo de 700 ms.
  return (
    <dialog
      ref={ref}
      aria-label={etiqueta}
      onCancel={(evento) => {
        // Escape: se cierra con la animación de salida del consumidor. Para
        // eso el diálogo tiene que seguir abierto; lo cierra el desmontaje.
        evento.preventDefault();
        onCerrar();
      }}
      onClick={(evento) => {
        if (evento.target === evento.currentTarget) onCerrar();
      }}
      onAnimationEnd={(evento) => {
        if (saliendo && evento.target === evento.currentTarget) onSalida?.();
      }}
      className={`${
        saliendo ? "modal-fondo-salida" : "modal-fondo"
      } fixed inset-0 m-0 h-dvh w-full max-w-none max-h-none border-0 p-0 backdrop:bg-transparent open:flex ${className}`}
    >
      {children}
    </dialog>
  );
}
