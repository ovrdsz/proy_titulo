"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

import type { EventoBitacora, TicketEstado } from "@/lib/datos";
import { Bitacora } from "./bitacora";
import {
  usePuenteActuaciones,
  type OpcionesRegistro,
} from "./puente-actuaciones";
import { RegistroActuacion } from "./registro-actuacion";
import { RevisionConformidad } from "./revision-conformidad";
import { RevisionEvidencia } from "./revision-evidencia";

const INTERVALO_SONDEO_MS = 5_000;

interface BitacoraEnVivoProps {
  codigo: string;
  eventosIniciales: EventoBitacora[];
  rol: "municipal" | "empresa";
  estado: TicketEstado;
  nombre: string;
  puedeRegistrar?: boolean;
  accionesPermitidas?: string[];
  puedeParticipar?: boolean;
  vencido?: boolean;
  diasMaximosPostergacion?: number;
  fechaVencimiento?: string;
}

export function BitacoraEnVivo({
  codigo,
  eventosIniciales,
  rol,
  estado,
  nombre,
  puedeRegistrar = true,
  accionesPermitidas = [],
  puedeParticipar = false,
  vencido = false,
  diasMaximosPostergacion = 1,
  fechaVencimiento,
}: BitacoraEnVivoProps) {
  const [eventos, setEventos] = useState<EventoBitacora[]>(eventosIniciales);
  const [evidencia, setEvidencia] = useState<EventoBitacora | null>(null);
  const [conformidad, setConformidad] = useState<EventoBitacora | null>(null);
  const [animados, setAnimados] = useState<ReadonlySet<number>>(new Set());
  const [destacados, setDestacados] = useState<ReadonlySet<number>>(new Set());
  const router = useRouter();
  const refSondeo = useRef(false);
  const refEventos = useRef(eventosIniciales);
  const refAnimados = useRef(new Set<number>());
  const refEstado = useRef(estado);
  const refDesplazoPorLlegada = useRef(false);
  const refPendienteDesplazar = useRef<number | null>(null);
  const refContenedor = useRef<HTMLDivElement>(null);
  const refDestacados = useRef(
    new Map<number, ReturnType<typeof setTimeout>>(),
  );

  const destacar = useCallback((id: number) => {
    const previo = refDestacados.current.get(id);
    if (previo) clearTimeout(previo);
    setDestacados((actuales) => new Set(actuales).add(id));
    refDestacados.current.set(
      id,
      setTimeout(() => {
        refDestacados.current.delete(id);
        setDestacados((actuales) => {
          const sinEse = new Set(actuales);
          sinEse.delete(id);
          return sinEse;
        });
      }, 2_000),
    );
  }, []);

  const incorporar = useCallback((nuevos: EventoBitacora[]) => {
    if (nuevos.length === 0) return;
    const conocidos = new Set(refEventos.current.map((e) => e.id));
    const ineditos = nuevos.filter((e) => !conocidos.has(e.id));
    if (ineditos.length === 0) return;

    refEventos.current = [...refEventos.current, ...ineditos];
    refAnimados.current = new Set([
      ...refAnimados.current,
      ...ineditos.map((e) => e.id),
    ]);
    ineditos.forEach((e) => destacar(e.id));
    if (!refDesplazoPorLlegada.current) {
      refDesplazoPorLlegada.current = true;
      refPendienteDesplazar.current = ineditos[0].id;
    }
    setEventos(refEventos.current);
    setAnimados(refAnimados.current);
  }, [destacar]);

  const agregarPropio = useCallback(
    (evento: EventoBitacora, opciones?: OpcionesRegistro) => {
      if (refEventos.current.some((e) => e.id === evento.id)) return;
      refEventos.current = [...refEventos.current, evento];
      refAnimados.current = new Set([...refAnimados.current, evento.id]);
      // Las acciones del panel de ticket aparecen animadas y resaltadas,
      // pero sin desplazar la vista (opciones.desplazar === false).
      if (opciones?.desplazar !== false) {
        refPendienteDesplazar.current = evento.id;
      }
      destacar(evento.id);
      setEventos(refEventos.current);
      setAnimados(refAnimados.current);
      // Una respuesta cambia el estado del ticket: refresca al instante para
      // que la opción de responder desaparezca sin esperar al sondeo.
      if (evento.tipo === "RESPUESTA") router.refresh();
    },
    [destacar, router],
  );

  // El panel de acciones del ticket entrega aquí el evento que creó.
  const puente = usePuenteActuaciones();
  useEffect(
    () => puente?.suscribir(agregarPropio),
    [puente, agregarPropio],
  );

  // Mantiene el estado de referencia al día tras cada recarga del servidor.
  useEffect(() => {
    refEstado.current = estado;
  }, [estado]);

  const sondear = useCallback(async () => {
    if (refSondeo.current) return;
    if (document.visibilityState !== "visible") return;
    refSondeo.current = true;
    try {
      const respuesta = await fetch(
        `/api/tickets/${encodeURIComponent(codigo)}/actuaciones`,
      );
      if (!respuesta.ok) return;
      const datos = (await respuesta.json()) as {
        actuaciones: EventoBitacora[];
        estado: TicketEstado;
      };
      incorporar(datos.actuaciones);
      // Si otra persona cambió el estado, se re-renderiza el servidor para
      // actualizar etiqueta, acciones, formularios y constancia. La bitácora
      // conserva sus eventos y el scroll.
      if (datos.estado && datos.estado !== refEstado.current) {
        refEstado.current = datos.estado;
        router.refresh();
      }
    } catch {
      // El sondeo nunca debe interrumpir la lectura de la bitácora.
    } finally {
      refSondeo.current = false;
    }
  }, [codigo, incorporar, router]);

  useEffect(() => {
    const intervalo = window.setInterval(
      () => void sondear(),
      INTERVALO_SONDEO_MS,
    );
    const alVolverALaPestana = () => {
      if (document.visibilityState === "visible") void sondear();
    };

    document.addEventListener("visibilitychange", alVolverALaPestana);
    return () => {
      window.clearInterval(intervalo);
      document.removeEventListener("visibilitychange", alVolverALaPestana);
    };
  }, [sondear]);

  useEffect(() => {
    const id = refPendienteDesplazar.current;
    if (id == null) return;
    refPendienteDesplazar.current = null;

    const nodo = refContenedor.current?.querySelector(
      `[data-evento-id="${id}"]`,
    );
    nodo?.scrollIntoView({
      // La bitácora mantiene sus animaciones aunque el sistema pida
      // movimiento reducido, para un comportamiento igual en todo equipo.
      behavior: "smooth",
      block: "center",
    });
  }, [eventos]);

  useEffect(
    () => () => {
      refDestacados.current.forEach((temporizador) =>
        clearTimeout(temporizador),
      );
      refDestacados.current.clear();
    },
    [],
  );

  return (
    <div ref={refContenedor}>
      <Bitacora
        eventos={eventos}
        nuevos={animados}
        destacados={destacados}
        onRevisarEvidencia={setEvidencia}
        onRevisarConformidad={setConformidad}
        codigo={codigo}
        accionesPermitidas={accionesPermitidas}
        puedeParticipar={puedeParticipar}
      />
      {evidencia ? (
        <RevisionEvidencia
          codigo={codigo}
          evento={evidencia}
          accionesPermitidas={accionesPermitidas}
          puedeParticipar={puedeParticipar}
          vencido={vencido}
          diasMaximosPostergacion={diasMaximosPostergacion}
          fechaVencimiento={fechaVencimiento}
          onCerrar={() => setEvidencia(null)}
        />
      ) : null}
      {conformidad ? (
        <RevisionConformidad
          codigo={codigo}
          evento={conformidad}
          accionesPermitidas={accionesPermitidas}
          puedeParticipar={puedeParticipar}
          vencido={vencido}
          diasMaximosPostergacion={diasMaximosPostergacion}
          fechaVencimiento={fechaVencimiento}
          onCerrar={() => setConformidad(null)}
        />
      ) : null}
      <RegistroActuacion
        codigo={codigo}
        rol={rol}
        estado={estado}
        nombre={nombre}
        puedeRegistrar={puedeRegistrar}
        onEnviado={agregarPropio}
      />
    </div>
  );
}
