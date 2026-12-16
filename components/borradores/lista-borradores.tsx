"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { IconoBasura, IconoLapiz } from "@/components/iconos";
import { Boton } from "@/components/ui/boton";
import { BotonEnlace } from "@/components/ui/boton-enlace";
import { Chip } from "@/components/ui/chip";
import { Dialogo } from "@/components/ui/dialogo";
import { InsigniaExito } from "@/components/ui/insignia-exito";
import { Tarjeta } from "@/components/ui/tarjeta";
import {
  datosVacios,
  detalleBorrador,
  fechaBorrador,
  tituloBorrador,
  type BorradorDTO,
} from "@/lib/borradores";
import {
  BorradorEliminado,
  eliminarBorradorRemoto,
  listarBorradoresRemotos,
  sincronizarBorrador,
} from "@/lib/borradores-cliente";
import {
  eliminarBorradorLocal,
  guardarBorradorLocal,
  listarBorradoresLocales,
  type BorradorLocal,
} from "@/lib/borradores-local";

interface BorradorVisible {
  id: string;
  remoteId: string | null;
  datos: BorradorLocal["datos"];
  fotos: number;
  adjuntos: number;
  actualizadoEn: string;
  pendiente: boolean;
  local: BorradorLocal | null;
}

function desdeLocal(local: BorradorLocal): BorradorVisible {
  return {
    id: local.id,
    remoteId: local.remoteId,
    datos: local.datos,
    fotos: local.fotos.length,
    adjuntos: local.adjuntos.length,
    actualizadoEn: local.actualizadoEn,
    pendiente: local.pendiente,
    local,
  };
}

function desdeRemoto(remoto: BorradorDTO): BorradorVisible {
  return {
    id: remoto.id,
    remoteId: remoto.id,
    datos: remoto.datos,
    fotos: remoto.fotos.length,
    adjuntos: remoto.adjuntos.length,
    actualizadoEn: remoto.fecha_actualizacion,
    pendiente: false,
    local: null,
  };
}

async function borrarTombstones(
  locales: BorradorLocal[],
  usuarioId: number,
): Promise<Set<string>> {
  const eliminados = new Set<string>();
  for (const local of locales.filter((item) => item.eliminado)) {
    if (!local.remoteId) {
      await eliminarBorradorLocal(local.id, usuarioId);
      continue;
    }
    try {
      await eliminarBorradorRemoto(local.remoteId);
      await eliminarBorradorLocal(local.id, usuarioId);
      eliminados.add(local.remoteId);
    } catch {
      // Sin conexión: se conserva oculto y se reintenta al volver a la lista.
      eliminados.add(local.remoteId);
    }
  }
  return eliminados;
}

export function ListaBorradores({
  usuarioId = 0,
}: {
  usuarioId?: number;
}) {
  const [borradores, setBorradores] = useState<BorradorVisible[]>([]);
  const [cargando, setCargando] = useState(true);
  const [sinConexion, setSinConexion] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [objetivo, setObjetivo] = useState<BorradorVisible | null>(null);
  const [vista, setVista] = useState<"confirmar" | "exito">("confirmar");
  const [saliendo, setSaliendo] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const temporizador = useRef<number | null>(null);

  function limpiarTemporizador() {
    if (temporizador.current !== null) window.clearTimeout(temporizador.current);
    temporizador.current = null;
  }

  useEffect(() => limpiarTemporizador, []);

  async function cargar() {
    setCargando(true);
    setError(null);
    const locales = await listarBorradoresLocales(usuarioId);
    const eliminados = await borrarTombstones(locales, usuarioId);
    const sincronizados = (
      await Promise.all(
        locales.map(async (local) => {
          if (!local.pendiente || local.eliminado) return local;
          try {
            const resultado = await sincronizarBorrador(local);
            if (resultado.conflicto) return local;
            await guardarBorradorLocal(resultado.borrador, usuarioId);
            return resultado.borrador;
          } catch (error) {
            if (error instanceof BorradorEliminado) {
              await eliminarBorradorLocal(local.id, usuarioId);
              return null;
            }
            return local;
          }
        }),
      )
    ).filter((local): local is BorradorLocal => local !== null);

    let remotos: BorradorDTO[] = [];
    let consultaOk = false;
    try {
      remotos = await listarBorradoresRemotos();
      setSinConexion(false);
      consultaOk = true;
    } catch {
      setSinConexion(true);
    }

    const idsRemotos = new Set(remotos.map((remoto) => remoto.id));
    let vigentes = sincronizados;
    if (consultaOk) {
      // Los borradores que el servidor reemplazó por el límite dejan de estar
      // sincronizados en este equipo.
      vigentes = sincronizados.filter(
        (local) =>
          local.pendiente ||
          !local.remoteId ||
          idsRemotos.has(local.remoteId),
      );
      for (const local of sincronizados) {
        if (!vigentes.includes(local)) await eliminarBorradorLocal(local.id, usuarioId);
      }
    }

    const visibles = vigentes
      .filter((local) => !local.eliminado)
      .map(desdeLocal);
    const idsLocales = new Set(
      visibles
        .map((item) => item.remoteId)
        .filter((id): id is string => Boolean(id)),
    );
    for (const remoto of remotos) {
      if (idsLocales.has(remoto.id) || eliminados.has(remoto.id)) continue;
      visibles.push(desdeRemoto(remoto));
    }

    visibles.sort(
      (a, b) =>
        new Date(b.actualizadoEn).getTime() - new Date(a.actualizadoEn).getTime(),
    );
    setBorradores(visibles);
    setCargando(false);
  }

  useEffect(() => {
    // Se difiere un tick para no encadenar renders desde el cuerpo del efecto.
    const carga = setTimeout(() => void cargar(), 0);
    return () => clearTimeout(carga);
  }, []);

  function abrirEliminacion(item: BorradorVisible) {
    limpiarTemporizador();
    setObjetivo(item);
    setVista("confirmar");
    setSaliendo(false);
  }

  function finalizarEliminacion() {
    limpiarTemporizador();
    setObjetivo(null);
    setVista("confirmar");
    setSaliendo(false);
  }

  function cerrarEliminacion() {
    if (saliendo || enviando) return;
    cerrarConAnimacion();
  }

  function cerrarConAnimacion() {
    limpiarTemporizador();
    setSaliendo(true);
    // El desmontaje ocurre cuando termina la animación de salida; este respaldo
    // entra solo si el evento no llega.
    temporizador.current = window.setTimeout(finalizarEliminacion, 700);
  }

  async function eliminar() {
    if (!objetivo || enviando) return;
    const item = objetivo;
    setEnviando(true);
    setError(null);
    let fallo = false;

    try {
      if (item.remoteId) await eliminarBorradorRemoto(item.remoteId);
      if (item.local) {
        await eliminarBorradorLocal(item.local.id, usuarioId);
      }
      setBorradores((previos) =>
        previos.filter((borrador) => borrador.id !== item.id),
      );
    } catch {
      // Se oculta de inmediato y se reintenta en la próxima carga.
      const base =
        item.local ??
        ({
          id: item.id,
          remoteId: item.remoteId,
          version: 0,
          datos: datosVacios(),
          fotos: [],
          adjuntos: [],
          fotosQuitar: [],
          adjuntosQuitar: [],
          actualizadoEn: item.actualizadoEn,
          pendiente: true,
          eliminado: false,
        } satisfies BorradorLocal);
      await guardarBorradorLocal(
        {
          ...base,
          datos: item.datos,
          eliminado: true,
          pendiente: true,
        },
        usuarioId,
      );
      setBorradores((previos) =>
        previos.filter((borrador) => borrador.id !== item.id),
      );
      setError(
        "No se pudo eliminar en el servidor. Se quitará de este equipo y se reintentará al recuperar la conexión.",
      );
      fallo = true;
    }

    setEnviando(false);
    if (fallo) {
      cerrarConAnimacion();
      return;
    }
    setVista("exito");
    temporizador.current = window.setTimeout(cerrarConAnimacion, 2_200);
  }

  if (cargando) {
    return (
      <Tarjeta className="p-6">
        <p role="status" className="text-sm font-medium text-ink-700">
          Cargando borradores…
        </p>
      </Tarjeta>
    );
  }

  return (
    <>
      {sinConexion ? (
        <p className="mb-4 rounded-lg border border-amarillo-100 bg-amarillo-50 px-3 py-2 text-sm font-medium text-amarillo">
          Sin conexión: se muestran los borradores guardados en este equipo. Los
          cambios se sincronizarán cuando vuelvas a estar en línea.
        </p>
      ) : null}

      {error ? (
        <p role="alert" className="mb-4 text-sm font-medium text-red-600">
          {error}
        </p>
      ) : null}

      {borradores.length === 0 ? (
        <Tarjeta className="p-6">
          <p className="text-sm font-bold text-ink-900">
            No hay borradores guardados
          </p>
          <p className="mt-1 text-sm text-ink-500">
            Lo que escribas en Nuevo ticket se guarda automáticamente y aparecerá
            aquí.
          </p>
          <Link
            href="/tickets/nuevo"
            className="mt-3 inline-flex text-sm font-medium text-verde-700 hover:text-verde-800"
          >
            Crear un ticket
          </Link>
        </Tarjeta>
      ) : (
        <ul className="space-y-3">
          {borradores.map((borrador) => (
            <li key={borrador.id} className="group relative">
              <Tarjeta className="p-4 transition-all group-hover:-translate-y-0.5 group-hover:border-verde-300 group-hover:shadow-panel sm:p-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-ink-900">
                      <Link
                        href={`/tickets/nuevo?borrador=${encodeURIComponent(borrador.id)}`}
                        className="rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-verde-600 focus-visible:ring-offset-2 after:absolute after:inset-0 after:rounded-xl"
                      >
                        {tituloBorrador(borrador.datos)}
                      </Link>
                    </p>
                    <p className="mt-1 text-sm text-ink-500">
                      {detalleBorrador(borrador.datos)}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      {borrador.fotos + borrador.adjuntos === 0 ? (
                        <span className="text-xs text-ink-400">
                          Sin fotos ni antecedentes
                        </span>
                      ) : (
                        <>
                          {borrador.fotos > 0 ? (
                            <Chip className="border-ink-200/70 bg-ink-50 text-ink-600">
                              {borrador.fotos}{" "}
                              {borrador.fotos === 1 ? "foto" : "fotos"}
                            </Chip>
                          ) : null}
                          {borrador.adjuntos > 0 ? (
                            <Chip className="border-ink-200/70 bg-ink-50 text-ink-600">
                              {borrador.adjuntos}{" "}
                              {borrador.adjuntos === 1
                                ? "antecedente"
                                : "antecedentes"}
                            </Chip>
                          ) : null}
                        </>
                      )}
                      <span
                        className={`text-xs font-medium ${
                          borrador.pendiente ? "text-amarillo" : "text-verde-700"
                        }`}
                      >
                        {borrador.pendiente ? "Sin sincronizar" : "Sincronizado"}
                      </span>
                    </div>
                    <p className="mt-2 text-xs text-ink-400">
                      Última edición: {fechaBorrador(borrador.actualizadoEn)}
                    </p>
                  </div>
                  <div className="relative z-10 flex shrink-0 flex-wrap items-center gap-2">
                    <BotonEnlace
                      href={`/tickets/nuevo?borrador=${encodeURIComponent(borrador.id)}`}
                      variant="secondary"
                      size="sm"
                      icon={<IconoLapiz className="h-3.5 w-3.5" />}
                    >
                      Reanudar
                    </BotonEnlace>
                    <Boton
                      variant="ghost"
                      size="sm"
                      onClick={() => abrirEliminacion(borrador)}
                      icon={<IconoBasura className="h-3.5 w-3.5" />}
                    >
                      Eliminar
                    </Boton>
                  </div>
                </div>
              </Tarjeta>
            </li>
          ))}
        </ul>
      )}

      {objetivo ? (
        <Dialogo
          etiqueta={vista === "exito" ? "Borrador eliminado" : "Eliminar borrador"}
          saliendo={saliendo}
          onCerrar={cerrarEliminacion}
          onSalida={finalizarEliminacion}
          className="items-center justify-center bg-black/40 p-4"
        >
          <div
            className={`${
              saliendo ? "modal-panel-salida" : "modal-panel"
            } w-full max-w-md rounded-xl border border-ink-200 bg-surface p-5 shadow-xl`}
          >
            {vista === "exito" ? (
              <div className="flex flex-col items-center py-3 text-center">
                <InsigniaExito tamano="lg" />
                <h3
                  className="exito-aparece mt-3 text-sm font-semibold text-ink-900"
                  style={{ animationDelay: "80ms" }}
                >
                  Borrador eliminado
                </h3>
                <p
                  className="exito-aparece mt-1 text-sm text-ink-500"
                  style={{ animationDelay: "140ms" }}
                >
                  El borrador se eliminó correctamente.
                </p>
              </div>
            ) : (
              <>
                <h3 className="text-sm font-semibold text-ink-900">
                  Eliminar borrador
                </h3>
                <p className="mt-1 text-sm text-ink-500">
                  Se eliminará «{tituloBorrador(objetivo.datos)}» de este equipo y
                  del servidor. Esta acción no se puede deshacer.
                </p>
                <div className="mt-4 flex justify-end gap-2">
                  <Boton
                    variant="ghost"
                    size="sm"
                    onClick={cerrarEliminacion}
                    disabled={enviando}
                  >
                    Cancelar
                  </Boton>
                  <Boton
                    variant="danger"
                    size="sm"
                    onClick={() => void eliminar()}
                    disabled={enviando}
                  >
                    {enviando ? "Eliminando…" : "Eliminar"}
                  </Boton>
                </div>
              </>
            )}
          </div>
        </Dialogo>
      ) : null}
    </>
  );
}
