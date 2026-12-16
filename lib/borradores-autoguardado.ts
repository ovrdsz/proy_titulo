"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import type { AdjuntoSeleccionado } from "./adjuntos";
import { hayContenidoBorrador, type ConflictoBorrador } from "./borradores";
import {
  BorradorEliminado,
  ErrorBorrador,
  materializarBorrador,
  sincronizarBorrador,
} from "./borradores-cliente";
import {
  eliminarBorradorLocal,
  guardarBorradorLocal,
  leerBorradorLocal,
  soportaBorradoresLocales,
  type BorradorLocal,
} from "./borradores-local";
import type { DatosNuevoTicket, FotoConArchivo } from "./nuevo-ticket";

export type EstadoBorrador =
  | "inactivo"
  | "guardando"
  | "guardado-local"
  | "sincronizando"
  | "sincronizado"
  | "conflicto"
  | "error";

export interface ContenidoBorrador {
  datos: DatosNuevoTicket;
  fotos: FotoConArchivo[];
  adjuntos: AdjuntoSeleccionado[];
}

export interface IdsSincronizados {
  fotos: Record<string, number>;
  adjuntos: Record<string, number>;
}

function nuevoId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `borrador-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function contenidoDesdeLocal(local: BorradorLocal): ContenidoBorrador {
  return {
    datos: local.datos,
    fotos: local.fotos.map((foto) => ({
      ...foto,
      url: URL.createObjectURL(foto.archivo),
    })),
    adjuntos: local.adjuntos.map((adjunto) => ({ ...adjunto })),
  };
}

function firma(
  datos: DatosNuevoTicket,
  fotos: FotoConArchivo[],
  adjuntos: AdjuntoSeleccionado[],
): string {
  return JSON.stringify([
    datos,
    fotos.map((foto) => [foto.id, foto.remoteId ?? null]),
    adjuntos.map((adjunto) => [adjunto.id, adjunto.remoteId ?? null]),
  ]);
}

export function useBorradorTicket({
  usuarioId = 0,
  borradorInicial,
  datos,
  fotos,
  adjuntos,
  hayCambios = true,
  onCargar,
  onSincronizado,
}: {
  usuarioId?: number;
  borradorInicial?: string;
  datos: DatosNuevoTicket;
  fotos: FotoConArchivo[];
  adjuntos: AdjuntoSeleccionado[];
  hayCambios?: boolean;
  onCargar: (contenido: ContenidoBorrador) => void;
  onSincronizado: (ids: IdsSincronizados) => void;
}) {
  const [estado, setEstado] = useState<EstadoBorrador>("inactivo");
  const [cargando, setCargando] = useState(Boolean(borradorInicial));
  const [error, setError] = useState<string | null>(null);
  const [conflicto, setConflicto] = useState<ConflictoBorrador | null>(null);
  const [listo, setListo] = useState(!borradorInicial);

  const borradorRef = useRef<BorradorLocal | null>(null);
  const datosRef = useRef(datos);
  const fotosRef = useRef(fotos);
  const adjuntosRef = useRef(adjuntos);
  const onCargarRef = useRef(onCargar);
  const onSincronizadoRef = useRef(onSincronizado);
  const sincronizandoRef = useRef(false);
  const pendienteRef = useRef(false);
  const sincronizarRef = useRef<
    (registro: BorradorLocal, forzar?: boolean) => Promise<void>
  >(async () => {});
  const conflictoRef = useRef(false);
  const saltarEfectoRef = useRef(false);
  const ultimaFirmaRef = useRef<string | null>(null);
  const cambiosRef = useRef(0);

  useEffect(() => {
    datosRef.current = datos;
    fotosRef.current = fotos;
    adjuntosRef.current = adjuntos;
    onCargarRef.current = onCargar;
    onSincronizadoRef.current = onSincronizado;
  }, [datos, fotos, adjuntos, onCargar, onSincronizado]);

  const construirRegistro = useCallback((): BorradorLocal | null => {
    const previo = borradorRef.current;
    const datosActuales = datosRef.current;
    const fotosActuales = fotosRef.current;
    const adjuntosActuales = adjuntosRef.current;

    if (
      !hayContenidoBorrador(
        datosActuales,
        fotosActuales.length,
        adjuntosActuales.length,
      )
    ) {
      return null;
    }

    const idsFotos = new Set(
      fotosActuales
        .map((foto) => foto.remoteId)
        .filter((id): id is number => typeof id === "number"),
    );
    const idsAdjuntos = new Set(
      adjuntosActuales
        .map((adjunto) => adjunto.remoteId)
        .filter((id): id is number => typeof id === "number"),
    );
    const fotosQuitar = new Set(previo?.fotosQuitar ?? []);
    const adjuntosQuitar = new Set(previo?.adjuntosQuitar ?? []);

    for (const foto of previo?.fotos ?? []) {
      if (foto.remoteId && !idsFotos.has(foto.remoteId)) {
        fotosQuitar.add(foto.remoteId);
      }
    }
    for (const adjunto of previo?.adjuntos ?? []) {
      if (adjunto.remoteId && !idsAdjuntos.has(adjunto.remoteId)) {
        adjuntosQuitar.add(adjunto.remoteId);
      }
    }

    return {
      id: previo?.id ?? nuevoId(),
      remoteId: previo?.remoteId ?? null,
      version: previo?.version ?? 0,
      datos: datosActuales,
      fotos: fotosActuales.map((foto) => ({
        id: foto.id,
        nombre: foto.nombre,
        tamano: foto.tamano,
        archivo: foto.archivo,
        remoteId: foto.remoteId,
      })),
      adjuntos: adjuntosActuales.map((adjunto) => ({ ...adjunto })),
      fotosQuitar: [...fotosQuitar],
      adjuntosQuitar: [...adjuntosQuitar],
      actualizadoEn: new Date().toISOString(),
      pendiente: true,
      eliminado: false,
    };
  }, []);

  useEffect(() => {
    const fusionar = (
      actual: BorradorLocal,
      remoto: BorradorLocal,
    ): BorradorLocal => {
      if (actual.id !== remoto.id) return remoto;
      const idsFotos = new Map(
        remoto.fotos.map((foto) => [foto.id, foto.remoteId]),
      );
      const idsAdjuntos = new Map(
        remoto.adjuntos.map((adjunto) => [adjunto.id, adjunto.remoteId]),
      );
      return {
        ...actual,
        remoteId: remoto.remoteId,
        version: remoto.version,
        fotos: actual.fotos.map((foto) => ({
          ...foto,
          remoteId: foto.remoteId ?? idsFotos.get(foto.id),
        })),
        adjuntos: actual.adjuntos.map((adjunto) => ({
          ...adjunto,
          remoteId: adjunto.remoteId ?? idsAdjuntos.get(adjunto.id),
        })),
      };
    };

    sincronizarRef.current = async (registro, forzar = false) => {
      if (conflictoRef.current) return;
      if (sincronizandoRef.current) {
        pendienteRef.current = true;
        return;
      }

      sincronizandoRef.current = true;
      const cambiosAlIniciar = cambiosRef.current;
      setEstado("sincronizando");
      try {
        const resultado = await sincronizarBorrador(registro, { forzar });

        if (resultado.conflicto) {
          conflictoRef.current = true;
          setConflicto(resultado.conflicto);
          setEstado("conflicto");
          await guardarBorradorLocal(registro, usuarioId);
          return;
        }

        const actual = borradorRef.current;
        const huboCambios = cambiosRef.current !== cambiosAlIniciar;
        const actualizado =
          huboCambios && actual
            ? fusionar(actual, resultado.borrador)
            : resultado.borrador;

        borradorRef.current = actualizado;
        await guardarBorradorLocal(actualizado, usuarioId);
        ultimaFirmaRef.current = firma(
          actualizado.datos,
          actualizado.fotos.map((foto) => ({ ...foto, url: "" })),
          actualizado.adjuntos,
        );
        onSincronizadoRef.current({
          fotos: Object.fromEntries(
            actualizado.fotos
              .filter((foto) => foto.remoteId)
              .map((foto) => [foto.id, foto.remoteId as number]),
          ),
          adjuntos: Object.fromEntries(
            actualizado.adjuntos
              .filter((adjunto) => adjunto.remoteId)
              .map((adjunto) => [adjunto.id, adjunto.remoteId as number]),
          ),
        });
        setEstado("sincronizado");
      } catch (error) {
        if (error instanceof BorradorEliminado) {
          await eliminarBorradorLocal(registro.id, usuarioId).catch(() => {});
          borradorRef.current = null;
          setError(error.message);
          setEstado("inactivo");
          return;
        }
        if (error instanceof ErrorBorrador && error.borrador) {
          const actual = borradorRef.current;
          const huboCambios = cambiosRef.current !== cambiosAlIniciar;
          const parcial =
            huboCambios && actual
              ? fusionar(actual, error.borrador)
              : error.borrador;
          borradorRef.current = parcial;
          await guardarBorradorLocal(parcial, usuarioId).catch(() => {});
          ultimaFirmaRef.current = firma(
            parcial.datos,
            parcial.fotos.map((foto) => ({ ...foto, url: "" })),
            parcial.adjuntos,
          );
          onSincronizadoRef.current({
            fotos: Object.fromEntries(
              parcial.fotos
                .filter((foto) => foto.remoteId)
                .map((foto) => [foto.id, foto.remoteId as number]),
            ),
            adjuntos: Object.fromEntries(
              parcial.adjuntos
                .filter((adjunto) => adjunto.remoteId)
                .map((adjunto) => [adjunto.id, adjunto.remoteId as number]),
            ),
          });
        }
        setEstado("guardado-local");
      } finally {
        sincronizandoRef.current = false;
        if (pendienteRef.current) {
          pendienteRef.current = false;
          if (borradorRef.current && !conflictoRef.current) {
            void sincronizarRef.current(borradorRef.current);
          }
        }
      }
    };
  }, [usuarioId]);

  useEffect(() => {
    if (!borradorInicial) return;

    let cancelado = false;
    const cargar = async () => {
      setCargando(true);
      setError(null);
      try {
        const soporta = await soportaBorradoresLocales(usuarioId);
        let local = soporta
          ? await leerBorradorLocal(borradorInicial, usuarioId)
          : null;

        if (!local) {
          const { obtenerBorradorRemoto } = await import(
            "./borradores-cliente"
          );
          const remoto = await obtenerBorradorRemoto(borradorInicial);
          if (!remoto) {
            if (!cancelado) {
              setError("El borrador ya no existe.");
              setListo(true);
            }
            return;
          }
          local = await materializarBorrador(remoto);
          if (soporta) await guardarBorradorLocal(local, usuarioId);
        }

        if (cancelado) return;
        borradorRef.current = local;
        saltarEfectoRef.current = true;
        ultimaFirmaRef.current = firma(
          local.datos,
          local.fotos.map((foto) => ({
            ...foto,
            url: "",
          })),
          local.adjuntos,
        );
        onCargarRef.current(contenidoDesdeLocal(local));
        setListo(true);
        setEstado(local.pendiente ? "guardado-local" : "sincronizado");
        if (local.pendiente) void sincronizarRef.current(local);
      } catch {
        if (!cancelado) {
          setError(
            "No se pudo abrir el borrador. Revisa la conexión e intenta nuevamente.",
          );
          setListo(true);
        }
      } finally {
        if (!cancelado) setCargando(false);
      }
    };

    void cargar();
    return () => {
      cancelado = true;
    };
  }, [borradorInicial, usuarioId]);

  const sincronizar = useCallback(
    (registro: BorradorLocal, forzar = false) =>
      sincronizarRef.current(registro, forzar),
    [],
  );

  useEffect(() => {
    if (!listo) return;
    // Un formulario intacto no crea borrador; el guardado manual sigue disponible.
    if (!borradorInicial && !hayCambios) return;
    // Sin IndexedDB no hay respaldo local; el guardado manual sigue disponible.
    if (typeof indexedDB === "undefined") return;
    if (saltarEfectoRef.current) {
      saltarEfectoRef.current = false;
      return;
    }

    const actual = construirRegistro();
    if (!actual) return;

    const firmaActual = firma(datos, fotos, adjuntos);
    if (firmaActual === ultimaFirmaRef.current) return;

    cambiosRef.current += 1;
    borradorRef.current = actual;
    setEstado("guardando");
    void guardarBorradorLocal(actual, usuarioId).catch(() => setEstado("error"));

    const temporizador = setTimeout(() => {
      void sincronizar(actual);
    }, 700);

    return () => clearTimeout(temporizador);
  }, [
    listo,
    hayCambios,
    borradorInicial,
    datos,
    fotos,
    adjuntos,
    construirRegistro,
    sincronizar,
    usuarioId,
  ]);

  useEffect(() => {
    const alVolverConexion = () => {
      if (borradorRef.current?.pendiente && !conflictoRef.current) {
        void sincronizar(borradorRef.current);
      }
    };
    const alSalir = () => {
      if (borradorRef.current) {
        void guardarBorradorLocal(borradorRef.current, usuarioId);
      }
    };

    window.addEventListener("online", alVolverConexion);
    window.addEventListener("pagehide", alSalir);
    return () => {
      window.removeEventListener("online", alVolverConexion);
      window.removeEventListener("pagehide", alSalir);
    };
  }, [sincronizar, usuarioId]);

  const guardarAhora = useCallback(async () => {
    const actual = construirRegistro();
    if (!actual) {
      setEstado("inactivo");
      return;
    }
    borradorRef.current = actual;
    setEstado("guardando");
    try {
      await guardarBorradorLocal(actual, usuarioId);
    } catch {
      setEstado("error");
      return;
    }
    await sincronizar(actual);
  }, [construirRegistro, sincronizar, usuarioId]);

  const descartar = useCallback(async () => {
    const actual = borradorRef.current;
    if (!actual) {
      if (borradorInicial) await eliminarBorradorLocal(borradorInicial, usuarioId);
      return;
    }

    let conservarTombstone = false;
    if (actual.remoteId) {
      try {
        const { eliminarBorradorRemoto } = await import("./borradores-cliente");
        await eliminarBorradorRemoto(actual.remoteId);
      } catch {
        // El tombstone local evita que reaparezca; la lista reintenta borrarlo.
        await guardarBorradorLocal({ ...actual, eliminado: true, pendiente: true }, usuarioId);
        conservarTombstone = true;
      }
    }
    if (!conservarTombstone) {
      await eliminarBorradorLocal(actual.id, usuarioId);
    }
    borradorRef.current = null;
    setConflicto(null);
    conflictoRef.current = false;
    setEstado("inactivo");
  }, [borradorInicial, usuarioId]);

  const recargarRemoto = useCallback(async () => {
    if (!conflicto) return;
    const local = await materializarBorrador(conflicto.borrador);
    await guardarBorradorLocal(local, usuarioId);
    borradorRef.current = local;
    conflictoRef.current = false;
    setConflicto(null);
    saltarEfectoRef.current = true;
    ultimaFirmaRef.current = firma(
      local.datos,
      local.fotos.map((foto) => ({ ...foto, url: "" })),
      local.adjuntos,
    );
    onCargarRef.current(contenidoDesdeLocal(local));
    setEstado("sincronizado");
  }, [conflicto, usuarioId]);

  const sobrescribir = useCallback(async () => {
    const actual = construirRegistro();
    if (!actual) return;
    conflictoRef.current = false;
    setConflicto(null);
    borradorRef.current = actual;
    await guardarBorradorLocal(actual, usuarioId);
    await sincronizar(actual, true);
  }, [construirRegistro, sincronizar, usuarioId]);

  return {
    estado,
    cargando,
    error,
    conflicto,
    guardarAhora,
    descartar,
    recargarRemoto,
    sobrescribir,
  };
}

export function mensajeEstadoBorrador(estado: EstadoBorrador): string {
  switch (estado) {
    case "guardando":
      return "Guardando en este equipo…";
    case "guardado-local":
      return "Guardado en este equipo; se sincronizará al recuperar la conexión.";
    case "sincronizando":
      return "Sincronizando borrador…";
    case "sincronizado":
      return "Borrador sincronizado.";
    case "conflicto":
      return "Este borrador cambió en otro equipo.";
    case "error":
      return "No se pudo guardar el borrador.";
    default:
      return "";
  }
}
