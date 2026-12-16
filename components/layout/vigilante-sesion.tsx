"use client";

import { useEffect, useState } from "react";
import { ModalResultado } from "@/components/admin/modal-resultado";
import { logout } from "@/lib/acciones";

const INTERVALO_MS = 7_000;

export function VigilanteSesion() {
  const [reemplazada, setReemplazada] = useState(false);

  useEffect(() => {
    if (reemplazada) return;

    let activo = true;
    let enVuelo = false;

    const revisar = async () => {
      if (enVuelo || document.visibilityState !== "visible") return;
      enVuelo = true;
      try {
        const respuesta = await fetch("/api/sesion", { cache: "no-store" });
        if (!activo || respuesta.status !== 401) return;
        const datos = (await respuesta.json().catch(() => null)) as {
          error?: string;
        } | null;
        if (datos?.error === "sesion-reemplazada") setReemplazada(true);
      } catch {
        // Sin conexión: se reintenta en el próximo ciclo.
      } finally {
        enVuelo = false;
      }
    };

    const intervalo = window.setInterval(() => void revisar(), INTERVALO_MS);
    const alVolverALaPestana = () => {
      if (document.visibilityState === "visible") void revisar();
    };

    document.addEventListener("visibilitychange", alVolverALaPestana);
    return () => {
      activo = false;
      window.clearInterval(intervalo);
      document.removeEventListener("visibilitychange", alVolverALaPestana);
    };
  }, [reemplazada]);

  if (!reemplazada) return null;

  return (
    <ModalResultado
      variante="error"
      titulo="Se inició sesión en otro dispositivo"
      detalle="Tu cuenta se usó en otro dispositivo. Esta sesión se cerró por seguridad."
      onCerrar={() => void logout()}
    />
  );
}
