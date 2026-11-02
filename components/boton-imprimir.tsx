"use client";

import { useState } from "react";

import { IconoImprimir } from "@/components/iconos";
import { Boton } from "@/components/ui/boton";

// Las fotografías del reporte cargan en diferido: sin forzar su descarga y
// esperarlas, el PDF sale con los recuadros vacíos.
// shortcut: `loading` diferido sólo se adelanta hasta 15 s de descarga; en
// reportes enormes puede imprimirse alguna foto todavía vacía.
const ESPERA_MAXIMA_MS = 15000;

export function BotonImprimir({ className = "" }: { className?: string }) {
  const [preparando, setPreparando] = useState(false);

  const imprimir = async () => {
    setPreparando(true);
    const pendientes = Array.from(document.querySelectorAll("img")).filter(
      (imagen) => !imagen.complete,
    );

    for (const imagen of pendientes) imagen.loading = "eager";

    await Promise.race([
      Promise.all(pendientes.map((imagen) => imagen.decode().catch(() => {}))),
      new Promise((listo) => setTimeout(listo, ESPERA_MAXIMA_MS)),
    ]);

    setPreparando(false);
    window.print();
  };

  return (
    <Boton
      type="button"
      size="sm"
      disabled={preparando}
      icon={<IconoImprimir className="h-3.5 w-3.5" />}
      className={className}
      onClick={imprimir}
    >
      {preparando ? "Preparando…" : "Imprimir o guardar PDF"}
    </Boton>
  );
}
