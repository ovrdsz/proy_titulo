"use client";

import {
  Children,
  Fragment,
  isValidElement,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type ChangeEvent,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { IconoCheck, IconoFlechaAbajo } from "@/components/iconos";

const controlBase =
  "w-full min-h-10 rounded-lg border border-ink-200/80 bg-surface text-sm text-ink-900 transition-colors focus:border-verde-500 focus:outline-none focus:ring-2 focus:ring-verde-500/25";

interface OpcionSelector {
  valor: string;
  etiqueta: ReactNode;
  deshabilitada: boolean;
  indice: number;
}

interface GrupoSelector {
  etiqueta?: ReactNode;
  opciones: OpcionSelector[];
}

interface PosicionMenu {
  top: number;
  bottom: number;
  left: number;
  width: number;
}

interface SelectorProps {
  id?: string;
  name?: string;
  value?: string | number;
  defaultValue?: string | number;
  disabled?: boolean;
  className?: string;
  children: ReactNode;
  "aria-label"?: string;
  "aria-describedby"?: string;
  onChange?: (evento: ChangeEvent<HTMLSelectElement>) => void;
}

function leerOpcion(hijo: ReactNode): OpcionSelector | null {
  if (!isValidElement(hijo) || hijo.type !== "option") return null;
  const props = hijo.props as {
    value?: string | number;
    disabled?: boolean;
    label?: ReactNode;
    children?: ReactNode;
  };
  const etiqueta = props.children ?? props.label ?? "";
  return {
    valor:
      props.value !== undefined
        ? String(props.value)
        : String(typeof etiqueta === "string" ? etiqueta : ""),
    etiqueta,
    deshabilitada: Boolean(props.disabled),
    indice: -1,
  };
}

function agregarOpciones(children: ReactNode, grupos: GrupoSelector[]) {
  Children.forEach(children, (hijo) => {
    if (!isValidElement(hijo)) return;

    if (hijo.type === Fragment) {
      agregarOpciones(
        (hijo.props as { children?: ReactNode }).children,
        grupos,
      );
      return;
    }

    if (hijo.type === "optgroup") {
      const props = hijo.props as { label?: ReactNode; children?: ReactNode };
      const opciones: OpcionSelector[] = [];
      Children.forEach(props.children, (opcion) => {
        const leida = leerOpcion(opcion);
        if (leida) opciones.push(leida);
      });
      if (opciones.length > 0) {
        grupos.push({ etiqueta: props.label, opciones });
      }
      return;
    }

    const opcion = leerOpcion(hijo);
    if (!opcion) return;
    const ultimo = grupos.at(-1);
    if (ultimo && ultimo.etiqueta === undefined) {
      ultimo.opciones.push(opcion);
    } else {
      grupos.push({ opciones: [opcion] });
    }
  });
}

function leerGrupos(children: ReactNode): GrupoSelector[] {
  const grupos: GrupoSelector[] = [];
  agregarOpciones(children, grupos);

  let indice = 0;
  for (const grupo of grupos) {
    for (const opcion of grupo.opciones) opcion.indice = indice++;
  }
  return grupos;
}

export function Selector({
  id,
  name,
  value,
  defaultValue,
  disabled = false,
  className = "",
  children,
  "aria-label": ariaLabel,
  "aria-describedby": ariaDescribedBy,
  onChange,
}: SelectorProps) {
  const grupos = leerGrupos(children);
  const planas = grupos.flatMap((grupo) => grupo.opciones);
  const primerDisponible = planas.find((opcion) => !opcion.deshabilitada);
  const esControlado = value !== undefined;
  const [valorInterno, setValorInterno] = useState(() =>
    String(value ?? defaultValue ?? primerDisponible?.valor ?? ""),
  );
  const [defaultAnterior, setDefaultAnterior] = useState(defaultValue);
  const [abierto, setAbierto] = useState(false);
  const [indiceActivo, setIndiceActivo] = useState(-1);
  const [posicion, setPosicion] = useState<PosicionMenu | null>(null);
  const [formDestino, setFormDestino] = useState<HTMLFormElement | null>(null);
  const [dialogoDestino, setDialogoDestino] = useState<HTMLDialogElement | null>(
    null,
  );
  const refBoton = useRef<HTMLButtonElement>(null);
  const refContenedor = useRef<HTMLDivElement>(null);
  const refMenu = useRef<HTMLDivElement>(null);
  const idReact = useId();
  const idControl = id ?? `selector-${idReact.replaceAll(":", "")}`;
  const idMenu = `${idControl}-menu`;

  const valorActual = esControlado ? String(value) : valorInterno;
  const seleccionada = planas.find(
    (opcion) => opcion.valor === valorActual,
  );

  if (!esControlado && defaultValue !== defaultAnterior) {
    setDefaultAnterior(defaultValue);
    if (defaultValue !== undefined) setValorInterno(String(defaultValue));
  }

  // El input oculto se porta al formulario para que no quede dentro del
  // <label> que envuelve al selector y no genere una segunda etiqueta.
  // El menú se porta al <dialog> contenedor (capa superior); en el body
  // quedaría detrás de un modal nativo abierto.
  useEffect(() => {
    setFormDestino(refContenedor.current?.closest("form") ?? null);
    setDialogoDestino(refContenedor.current?.closest("dialog") ?? null);
  }, []);

  const medir = useCallback(() => {
    const rect = refBoton.current?.getBoundingClientRect();
    if (!rect) return;
    setPosicion({
      top: rect.top,
      bottom: rect.bottom,
      left: rect.left,
      width: rect.width,
    });
  }, []);

  useEffect(() => {
    if (!abierto) return;
    medir();

    const alDesplazar = () => medir();
    const alPresionarFuera = (evento: PointerEvent) => {
      const objetivo = evento.target as Node;
      if (
        refContenedor.current?.contains(objetivo) ||
        refMenu.current?.contains(objetivo)
      ) {
        return;
      }
      setAbierto(false);
    };

    window.addEventListener("resize", alDesplazar);
    window.addEventListener("scroll", alDesplazar, true);
    document.addEventListener("pointerdown", alPresionarFuera);
    return () => {
      window.removeEventListener("resize", alDesplazar);
      window.removeEventListener("scroll", alDesplazar, true);
      document.removeEventListener("pointerdown", alPresionarFuera);
    };
  }, [abierto, medir]);

  function abrir() {
    if (disabled) return;
    if (abierto) {
      setAbierto(false);
      return;
    }
    const disponible = planas.find(
      (opcion) => opcion.valor === valorActual && !opcion.deshabilitada,
    );
    setIndiceActivo(disponible?.indice ?? primerDisponible?.indice ?? -1);
    medir();
    setAbierto(true);
  }

  function elegir(opcion: OpcionSelector) {
    if (opcion.deshabilitada) return;
    if (opcion.valor !== valorActual) {
      if (!esControlado) setValorInterno(opcion.valor);
      onChange?.({
        target: { value: opcion.valor },
      } as ChangeEvent<HTMLSelectElement>);
    }
    setAbierto(false);
    refBoton.current?.focus();
  }

  function mover(direccion: 1 | -1) {
    const disponibles = planas.filter((opcion) => !opcion.deshabilitada);
    if (disponibles.length === 0) return;
    const posicionActual = disponibles.findIndex(
      (opcion) => opcion.indice === indiceActivo,
    );
    const siguiente =
      posicionActual === -1
        ? 0
        : (posicionActual + direccion + disponibles.length) %
          disponibles.length;
    setIndiceActivo(disponibles[siguiente].indice);
  }

  function manejarTecla(evento: KeyboardEvent<HTMLButtonElement>) {
    if (disabled) return;

    if (evento.key === "ArrowDown") {
      evento.preventDefault();
      if (!abierto) abrir();
      else mover(1);
      return;
    }
    if (evento.key === "ArrowUp") {
      evento.preventDefault();
      if (!abierto) abrir();
      else mover(-1);
      return;
    }
    if (evento.key === "Home" && abierto) {
      evento.preventDefault();
      const primera = planas.find((opcion) => !opcion.deshabilitada);
      if (primera) setIndiceActivo(primera.indice);
      return;
    }
    if (evento.key === "End" && abierto) {
      evento.preventDefault();
      const ultima = [...planas]
        .reverse()
        .find((opcion) => !opcion.deshabilitada);
      if (ultima) setIndiceActivo(ultima.indice);
      return;
    }
    if (evento.key === "Enter" || evento.key === " ") {
      evento.preventDefault();
      if (!abierto) {
        abrir();
        return;
      }
      const opcion = planas.find((item) => item.indice === indiceActivo);
      if (opcion) elegir(opcion);
      return;
    }
    if (evento.key === "Escape" && abierto) {
      evento.preventDefault();
      setAbierto(false);
      return;
    }
    if (evento.key === "Tab") setAbierto(false);
  }

  const indiceActivoVisible =
    abierto && indiceActivo >= 0 ? `${idMenu}-opcion-${indiceActivo}` : undefined;

  const estiloMenu = (() => {
    if (!posicion || typeof window === "undefined") return {};
    const margen = 8;
    const ancho = Math.min(posicion.width, window.innerWidth - margen * 2);
    const izquierda = Math.min(
      Math.max(margen, posicion.left),
      window.innerWidth - ancho - margen,
    );
    const espacioAbajo = window.innerHeight - posicion.bottom - margen;
    const espacioArriba = posicion.top - margen;
    const haciaArriba = espacioAbajo < 180 && espacioArriba > espacioAbajo;
    const alto = Math.min(320, haciaArriba ? espacioArriba : espacioAbajo);

    return haciaArriba
      ? {
          left: izquierda,
          width: ancho,
          maxHeight: alto,
          bottom: window.innerHeight - posicion.top + 4,
        }
      : {
          left: izquierda,
          width: ancho,
          maxHeight: alto,
          top: posicion.bottom + 4,
        };
  })();

  return (
    <div ref={refContenedor} className="relative">
      {name && formDestino
        ? createPortal(
            <input
              type="hidden"
              name={name}
              value={valorActual}
              disabled={disabled}
            />,
            formDestino,
          )
        : null}
      <button
        ref={refBoton}
        type="button"
        id={idControl}
        role="combobox"
        aria-label={ariaLabel}
        aria-describedby={ariaDescribedBy}
        aria-haspopup="listbox"
        aria-expanded={abierto}
        aria-controls={idMenu}
        aria-activedescendant={indiceActivoVisible}
        data-value={valorActual}
        disabled={disabled}
        onClick={abrir}
        onKeyDown={manejarTecla}
        className={`flex items-center justify-between gap-2 px-3 text-left disabled:cursor-not-allowed disabled:opacity-60 ${controlBase} ${className}`}
      >
        <span className="min-w-0 flex-1 truncate">
          {seleccionada?.etiqueta ?? ""}
        </span>
        <IconoFlechaAbajo
          className={`h-3.5 w-3.5 shrink-0 text-ink-400 transition-transform ${
            abierto ? "rotate-180" : ""
          }`}
        />
      </button>

      {abierto && posicion
        ? createPortal(
            <div
              ref={refMenu}
              id={idMenu}
              role="listbox"
              aria-label="Opciones"
              className="selector-opciones fixed z-50 overflow-y-auto rounded-xl border border-ink-200/70 bg-surface p-1 shadow-panel"
              style={estiloMenu}
            >
              {grupos.map((grupo, indiceGrupo) => (
                <div
                  key={indiceGrupo}
                  role="group"
                  aria-label={
                    typeof grupo.etiqueta === "string" ? grupo.etiqueta : undefined
                  }
                >
                  {grupo.etiqueta ? (
                    <p
                      aria-hidden="true"
                      className="px-3 pb-1 pt-2 text-xs font-semibold uppercase tracking-[0.08em] text-ink-400"
                    >
                      {grupo.etiqueta}
                    </p>
                  ) : null}
                  {grupo.opciones.map((opcion) => {
                    const activa = indiceActivo === opcion.indice;
                    const seleccionadaActual = opcion.valor === valorActual;
                    return (
                      <button
                        key={opcion.indice}
                        id={`${idMenu}-opcion-${opcion.indice}`}
                        type="button"
                        role="option"
                        aria-selected={seleccionadaActual}
                        aria-disabled={opcion.deshabilitada}
                        disabled={opcion.deshabilitada}
                        data-value={opcion.valor}
                        onMouseDown={(evento) => evento.preventDefault()}
                        onMouseEnter={() => {
                          if (!opcion.deshabilitada) {
                            setIndiceActivo(opcion.indice);
                          }
                        }}
                        onClick={() => elegir(opcion)}
                        className={`flex min-h-10 w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm transition-colors ${
                          opcion.deshabilitada
                            ? "cursor-not-allowed text-ink-300"
                            : activa
                              ? "bg-verde-50 text-verde-800"
                              : "text-ink-700 hover:bg-ink-50"
                        } ${seleccionadaActual ? "font-medium" : ""}`}
                      >
                        <span className="min-w-0 truncate">{opcion.etiqueta}</span>
                        {seleccionadaActual ? (
                          <IconoCheck className="h-3.5 w-3.5 shrink-0 text-verde-700" />
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>,
            dialogoDestino ?? document.body,
          )
        : null}
    </div>
  );
}
