"use client";

import { useEffect, useRef } from "react";

/**
 * Avisa al servidor cuando el usuario abre de verdad el detalle del ticket.
 * Se ejecuta en el navegador para no confundir las precargas y refrescos de
 * Next con una visita del usuario.
 */
export function RegistrarVistaTicket({ codigo }: { codigo: string }) {
  const registrado = useRef<string | null>(null);

  useEffect(() => {
    if (registrado.current === codigo) return;
    registrado.current = codigo;
    void fetch(`/api/tickets/${encodeURIComponent(codigo)}/visto`, {
      method: "POST",
    }).catch(() => {
      // La marca de apertura no debe interrumpir la lectura del ticket.
    });
  }, [codigo]);

  return null;
}
