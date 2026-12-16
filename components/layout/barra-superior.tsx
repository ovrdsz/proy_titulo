"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { logout } from "@/lib/acciones";
import { limpiarBorradoresLocales } from "@/lib/borradores-local";
import {
  PUNTO_NOTIFICACION,
  TITULO_NOTIFICACION,
  anexarPagina,
  formatearContador,
  fusionarPrimeraPagina,
  type NotificacionResumen,
  type ResumenNotificaciones,
} from "@/lib/notificaciones";
import type { UsuarioSesion } from "@/lib/sesion";
import { IconoCampana, IconoMenu, IconoSalir } from "../iconos";
import { BotonTema } from "./boton-tema";
import { iniciales } from "./iniciales";

const INTERVALO_SONDEO_MS = 5_000;

async function sesionExpirada(respuesta: Response) {
  if (respuesta.status !== 401) return false;
  const datos = (await respuesta.json().catch(() => null)) as {
    error?: string;
  } | null;
  // Si la reemplazó otro dispositivo, el VigilanteSesion muestra el aviso.
  if (datos?.error !== "sesion-reemplazada") void logout();
  return true;
}

export function BarraSuperior({
  usuario,
  notificacionesIniciales,
  onAbrirMenu,
}: {
  usuario: UsuarioSesion;
  notificacionesIniciales: ResumenNotificaciones;
  onAbrirMenu?: () => void;
}) {
  const [notificacionesAbiertas, setNotificacionesAbiertas] = useState(false);
  const [cicloCampana, setCicloCampana] = useState(0);
  const [noLeidas, setNoLeidas] = useState(notificacionesIniciales.noLeidas);
  const [total, setTotal] = useState(notificacionesIniciales.total);
  const [notificaciones, setNotificaciones] = useState<NotificacionResumen[]>(
    notificacionesIniciales.notificaciones,
  );
  const [marcando, setMarcando] = useState(false);
  const [cargandoMas, setCargandoMas] = useState(false);
  const [agotado, setAgotado] = useState(false);
  const refNotificaciones = useRef<HTMLDivElement>(null);
  const refLista = useRef<HTMLUListElement>(null);
  const refCentinela = useRef<HTMLLIElement>(null);
  const refSondeo = useRef(false);
  const refMarcasPendientes = useRef(0);
  const refCargandoMas = useRef(false);
  const paginaRef = useRef(1);

  const hayMas = !agotado && notificaciones.length < total;

  const cargarPrimeraPagina = useCallback(async () => {
    try {
      const respuesta = await fetch("/api/notificaciones");
      if ((await sesionExpirada(respuesta)) || !respuesta.ok) return;
      const datos = (await respuesta.json()) as ResumenNotificaciones;
      setNoLeidas(datos.noLeidas);
      setTotal(datos.total);
      setNotificaciones((actuales) =>
        fusionarPrimeraPagina(actuales, datos.notificaciones),
      );
    } catch {
      // La campana nunca debe interrumpir la navegación.
    }
  }, []);

  const cargarSiguiente = useCallback(async () => {
    if (refCargandoMas.current) return;
    refCargandoMas.current = true;
    setCargandoMas(true);
    const siguientePagina = paginaRef.current + 1;
    try {
      const respuesta = await fetch(
        `/api/notificaciones?page=${siguientePagina}`,
      );
      if ((await sesionExpirada(respuesta)) || !respuesta.ok) return;
      const datos = (await respuesta.json()) as ResumenNotificaciones;
      paginaRef.current = siguientePagina;
      setNoLeidas(datos.noLeidas);
      setTotal(datos.total);
      setNotificaciones((actuales) =>
        anexarPagina(actuales, datos.notificaciones),
      );
      if (datos.notificaciones.length === 0) setAgotado(true);
    } catch {
      // Sin acción: el centinela reintenta al volver a quedar visible.
    } finally {
      refCargandoMas.current = false;
      setCargandoMas(false);
    }
  }, []);

  useEffect(() => {
    const sondear = async () => {
      if (refSondeo.current || refMarcasPendientes.current > 0) return;
      if (document.visibilityState !== "visible") return;
      refSondeo.current = true;
      try {
        await cargarPrimeraPagina();
      } finally {
        refSondeo.current = false;
      }
    };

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
  }, [cargarPrimeraPagina]);

  useEffect(() => {
    if (!notificacionesAbiertas) return;

    const alPresionarFuera = (evento: MouseEvent) => {
      if (!refNotificaciones.current?.contains(evento.target as Node)) {
        setNotificacionesAbiertas(false);
      }
    };
    const alPresionarEscape = (evento: KeyboardEvent) => {
      if (evento.key === "Escape") setNotificacionesAbiertas(false);
    };

    document.addEventListener("mousedown", alPresionarFuera);
    document.addEventListener("keydown", alPresionarEscape);
    return () => {
      document.removeEventListener("mousedown", alPresionarFuera);
      document.removeEventListener("keydown", alPresionarEscape);
    };
  }, [notificacionesAbiertas]);

  const refCargarSiguiente = useRef(cargarSiguiente);
  useEffect(() => {
    refCargarSiguiente.current = cargarSiguiente;
  }, [cargarSiguiente]);

  useEffect(() => {
    if (!notificacionesAbiertas || !hayMas) return;
    if (typeof IntersectionObserver === "undefined") return;
    const lista = refLista.current;
    const centinela = refCentinela.current;
    if (!lista || !centinela) return;

    const observador = new IntersectionObserver(
      (entradas) => {
        if (entradas.some((entrada) => entrada.isIntersecting)) {
          void refCargarSiguiente.current();
        }
      },
      { root: lista, rootMargin: "80px" },
    );
    observador.observe(centinela);
    return () => observador.disconnect();
  }, [notificacionesAbiertas, hayMas, notificaciones.length]);

  const alternarNotificaciones = () => {
    const abriendo = !notificacionesAbiertas;
    setNotificacionesAbiertas(abriendo);
    if (abriendo) {
      setCicloCampana((ciclo) => ciclo + 1);
      void cargarPrimeraPagina();
    }
  };

  const marcarLeidas = async () => {
    setMarcando(true);
    refMarcasPendientes.current += 1;
    setNotificaciones((actuales) =>
      actuales.map((n) => ({ ...n, leida: true })),
    );
    setNoLeidas(0);
    try {
      await fetch("/api/notificaciones/marcar-leidas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      await cargarPrimeraPagina();
    } catch {
      // Idem: sin acción destructiva si falla.
    } finally {
      refMarcasPendientes.current -= 1;
      setMarcando(false);
    }
  };

  const alAbrirNotificacion = (notificacion: NotificacionResumen) => {
    setNotificacionesAbiertas(false);
    if (notificacion.leida) return;

    setNotificaciones((actuales) =>
      actuales.map((item) =>
        item.id === notificacion.id ? { ...item, leida: true } : item,
      ),
    );
    setNoLeidas((valor) => Math.max(0, valor - 1));

    refMarcasPendientes.current += 1;
    void fetch("/api/notificaciones/marcar-leidas", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids: [notificacion.id] }),
    })
      .catch(() => {
        // Si falla, el próximo sondeo resincroniza.
      })
      .finally(() => {
        refMarcasPendientes.current -= 1;
      });
  };

  return (
    <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-2 border-b border-ink-200/70 bg-surface px-4 sm:gap-4 sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onAbrirMenu}
          aria-label="Abrir menú de navegación"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-ink-200/70 bg-ink-50/60 text-ink-500 transition duration-150 hover:bg-ink-100 active:scale-95 lg:hidden"
        >
          <IconoMenu className="h-4 w-4" />
        </button>
      </div>
      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
        <div ref={refNotificaciones} className="relative">
          <button
            type="button"
            aria-label={
              noLeidas > 0
                ? `Notificaciones, ${noLeidas} sin leer`
                : "Notificaciones"
            }
            aria-expanded={notificacionesAbiertas}
            onClick={alternarNotificaciones}
            className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-ink-200/70 bg-ink-50/60 text-ink-500 transition duration-150 hover:bg-ink-100 active:scale-95"
          >
            <span
              key={cicloCampana}
              className={`flex origin-top items-center justify-center ${
                cicloCampana > 0 ? "campana-sacudida" : ""
              }`}
            >
              <IconoCampana className="h-4 w-4" />
            </span>
            {noLeidas > 0 ? (
              <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-rojo-700 px-1 text-xs font-semibold tabular-nums text-white">
                {formatearContador(noLeidas)}
              </span>
            ) : null}
          </button>
          <div
            className={`${notificacionesAbiertas ? "visible translate-y-0 opacity-100 notificaciones-entrada origin-top sm:origin-top-right" : "invisible -translate-y-1 opacity-0"} fixed left-4 right-4 top-16 z-20 rounded-xl border border-ink-200/70 bg-surface shadow-panel transition-all duration-150 ease-out motion-reduce:transition-none sm:absolute sm:left-auto sm:right-0 sm:top-10 sm:w-80`}
          >
            <div className="flex items-center justify-between border-b border-ink-100 px-4 py-3">
              <p className="text-sm font-semibold text-ink-900">
                Notificaciones
              </p>
              <button
                type="button"
                onClick={marcarLeidas}
                disabled={notificaciones.length === 0 || marcando}
                className="text-xs font-medium text-verde-700 transition-colors hover:text-verde disabled:cursor-default disabled:text-ink-300"
              >
                Marcar como leídas
              </button>
            </div>
            {notificaciones.length === 0 ? (
              <p className="px-4 py-6 text-center text-sm text-ink-400">
                No tienes notificaciones.
              </p>
            ) : (
              <ul
                ref={refLista}
                className="max-h-[20rem] divide-y divide-ink-100 overflow-y-auto overscroll-contain"
              >
                {notificaciones.map((n) => (
                  <li key={n.id}>
                    <Link
                      href={n.href}
                      onClick={() => alAbrirNotificacion(n)}
                      className={`flex items-start gap-2.5 px-4 py-3 transition-colors hover:bg-ink-50/60 active:bg-ink-100/70 ${
                        n.leida ? "" : "bg-verde-50/50"
                      }`}
                    >
                      <span
                        className={`mt-1 h-1.5 w-1.5 shrink-0 rounded-full ${PUNTO_NOTIFICACION[n.tipo]}`}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-2">
                          <p
                            className={`min-w-0 text-sm leading-snug ${
                              n.leida
                                ? "text-ink-700"
                                : "font-semibold text-ink-900"
                            }`}
                          >
                            {TITULO_NOTIFICACION[n.tipo]}
                          </p>
                          <span className="shrink-0 font-mono text-xs text-ink-400">
                            {n.codigo}
                          </span>
                        </div>
                        <p
                          className={`mt-0.5 line-clamp-2 text-xs leading-snug wrap-break-word ${
                            n.leida ? "text-ink-500" : "text-ink-700"
                          }`}
                        >
                          {n.texto}
                        </p>
                        <p className="mt-1 text-xs tabular-nums text-ink-400">
                          {n.cuando}
                        </p>
                      </div>
                    </Link>
                  </li>
                ))}
                <li
                  ref={refCentinela}
                  className="px-4 py-2 text-center text-xs text-ink-400"
                >
                  {cargandoMas
                    ? "Cargando más…"
                    : hayMas
                      ? ""
                      : "No hay más notificaciones de los últimos 2 meses"}
                </li>
              </ul>
            )}
          </div>
        </div>
        <BotonTema />
        <div
          className="flex h-9 w-9 items-center justify-center rounded-lg bg-verde-600 text-xs font-semibold text-white"
          title={`${usuario.nombre} · ${usuario.empresa?.nombre ?? "Personal municipal"}`}
        >
          {iniciales(usuario.nombre)}
        </div>
        <form
          onSubmit={async (evento) => {
            evento.preventDefault();
            await limpiarBorradoresLocales(usuario.id).catch(() => {});
            await logout();
          }}
        >
          <button
            type="submit"
            aria-label="Cerrar sesión"
            title="Cerrar sesión"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-ink-200/70 bg-ink-50/60 text-ink-500 transition duration-150 hover:bg-ink-100 hover:text-ink-800 active:scale-95"
          >
            <IconoSalir className="h-4 w-4" />
          </button>
        </form>
      </div>
    </header>
  );
}
