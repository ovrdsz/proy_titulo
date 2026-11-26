"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";

import {
  IconoCheck,
  IconoCheckCircular,
  IconoRepetir,
} from "@/components/iconos";
import {
  AvisoFotos,
  BotonesAdjuntar,
  CuadriculaFotos,
  useFotosAdjuntas,
} from "@/components/fotos-adjuntas";
import {
  BotonAdjuntarAntecedentes,
  ListaAdjuntosSeleccionados,
  useAdjuntos,
} from "@/components/adjuntos";
import { Boton } from "@/components/ui/boton";
import { Campo, CampoTexto } from "@/components/ui/campo";
import { Dialogo } from "@/components/ui/dialogo";
import { InsigniaExito } from "@/components/ui/insignia-exito";
import {
  erroresDeArchivos,
  mensajeGeneralDesdeCuerpo,
  mensajeParaEstado,
  type ContextoEnvio,
} from "@/lib/errores-envio";
import { MAX_TEXTO_LARGO } from "@/lib/limites";
import {
  formatearFecha,
  hoyEnSantiago,
  mapearActuacion,
  sumarDiasHabiles,
  type ActuacionDTO,
} from "@/lib/tickets";
import { usePuenteActuaciones } from "@/components/puente-actuaciones";

const CONTEXTO_ACTUACION: ContextoEnvio = {
  registro: "los datos",
  permiso: "registrar esta actuación",
};

interface Exito {
  titulo: string;
  detalle: string;
}

interface Accion {
  tipo: string;
  etiqueta: string;
  titulo: string;
  descripcion: string;
  requiereTexto: boolean;
  variant: "primary" | "secondary" | "ghost";
  icono: ReactNode;
  exito: Exito;
}

const ACCIONES: Accion[] = [
    {
      tipo: "SOLICITUD_SUBSANACION",
      etiqueta: "Solicitar nueva subsanación",
      titulo: "Solicitar nueva subsanación",
      descripcion:
        "Indica qué aspectos de la respuesta todavía están pendientes.",
      requiereTexto: true,
      variant: "secondary",
      icono: <IconoRepetir className="h-3.5 w-3.5" />,
      exito: {
        titulo: "Subsanación solicitada",
        detalle: "La solicitud quedó registrada en la bitácora.",
      },
    },
    {
      tipo: "CONFORMIDAD",
      etiqueta: "Dar conformidad",
      titulo: "Dar conformidad",
      descripcion:
        "Describe la verificación realizada. Quedará en la constancia de cierre.",
      requiereTexto: true,
      variant: "primary",
      icono: <IconoCheck className="h-3.5 w-3.5" />,
      exito: {
        titulo: "Conformidad registrada",
        detalle: "La constancia de cierre quedó registrada en la bitácora.",
      },
    },
    {
      tipo: "CIERRE",
      etiqueta: "Cerrar ticket",
      titulo: "Cerrar ticket",
      descripcion: "Puedes agregar un comentario final de cierre.",
      requiereTexto: false,
      variant: "primary",
      icono: <IconoCheckCircular className="h-3.5 w-3.5" />,
      exito: {
        titulo: "Ticket cerrado",
        detalle: "El cierre quedó registrado en la bitácora.",
      },
    },
    {
      tipo: "REAPERTURA",
      etiqueta: "Reabrir ticket",
      titulo: "Reabrir ticket",
      descripcion:
        "El historial se conserva. Indica el motivo de la reapertura.",
      requiereTexto: false,
      variant: "primary",
      icono: <IconoRepetir className="h-3.5 w-3.5" />,
      exito: {
        titulo: "Ticket reabierto",
        detalle: "La reapertura quedó registrada en la bitácora.",
      },
    },
];

interface AccionesTicketProps {
  codigo: string;
  accionesPermitidas: string[];
  puedeParticipar: boolean;
  vencido?: boolean;
  diasMaximosPostergacion?: number;
  fechaVencimiento?: string;
  /** Avisa cuándo hay un formulario abierto, para que quien lo aloja no lo desmonte. */
  onPanelAbierto?: (abierto: boolean) => void;
  /** Avisa cuando una acción terminó con éxito y su confirmación ya se cerró. */
  onAccionCompletada?: (tipo: string) => void;
}

export function AccionesTicket({
  codigo,
  accionesPermitidas,
  puedeParticipar,
  vencido = false,
  diasMaximosPostergacion = 1,
  fechaVencimiento,
  onPanelAbierto,
  onAccionCompletada,
}: AccionesTicketProps) {
  const router = useRouter();
  const puente = usePuenteActuaciones();
  const [accion, setAccion] = useState<Accion | null>(null);
  const [vista, setVista] = useState<
    "formulario" | "exito" | "preguntarCierre"
  >("formulario");
  const [saliendo, setSaliendo] = useState(false);
  const [exito, setExito] = useState<Exito | null>(null);
  const [texto, setTexto] = useState("");
  const [postergar, setPostergar] = useState(false);
  const [diasPostergacion, setDiasPostergacion] = useState("");
  const [errorPlazo, setErrorPlazo] = useState<string | null>(null);
  const {
    fotos,
    avisoFotos,
    procesando,
    erroresFotos,
    marcarErroresFotos,
    agregar,
    quitar,
    limpiar,
  } = useFotosAdjuntas();
  const {
    adjuntos,
    aviso: avisoAdjuntos,
    errores: erroresAdjuntos,
    marcarErrores: marcarErroresAdjuntos,
    agregar: agregarAntecedentes,
    quitar: quitarAntecedente,
    limpiar: limpiarAntecedentes,
  } = useAdjuntos();
  const [enviando, setEnviando] = useState(false);
  const [cerrando, setCerrando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const refTemporizadores = useRef<number[]>([]);
  const refCompletada = useRef(false);

  useEffect(
    () => () => {
      refTemporizadores.current.forEach((id) => window.clearTimeout(id));
      refTemporizadores.current = [];
    },
    [],
  );

  const acciones = ACCIONES.filter(
    (item) => puedeParticipar && accionesPermitidas.includes(item.tipo),
  );
  // Se mantiene montado mientras haya un modal abierto. Al confirmar, el
  // estado del ticket puede cambiar a uno sin acciones (por ejemplo CERRADO →
  // ABIERTO al reabrir, o RESPONDIDO → REQUIERE_NUEVA_SUBSANACION al solicitar
  // una subsanación); si el componente se desmontara, desaparecería también la
  // confirmación visual antes de mostrarse.
  if (acciones.length === 0 && !accion) return null;

  // Si el estado no ofrece ninguna acción marcada como primaria (por ejemplo,
  // solo solicitar nueva subsanación), la primera disponible toma el verde
  // para que el panel nunca quede sin una acción destacada.
  const hayPrimaria = acciones.some((item) => item.variant === "primary");

  const esSolicitud = accion?.tipo === "SOLICITUD_SUBSANACION";
  const agregaPlazo = esSolicitud && (vencido || postergar);
  const diasNumero = Number(diasPostergacion);
  const diasValidos =
    Number.isInteger(diasNumero) &&
    diasNumero >= 1 &&
    diasNumero <= diasMaximosPostergacion;
  const nuevaFecha =
    agregaPlazo && diasValidos
      ? formatearFecha(sumarDiasHabiles(hoyEnSantiago(), diasNumero))
      : null;

  function limpiarTemporizadores() {
    refTemporizadores.current.forEach((id) => window.clearTimeout(id));
    refTemporizadores.current = [];
  }

  function finalizarCierre() {
    const completada = refCompletada.current;
    const tipo = accion?.tipo;
    refCompletada.current = false;
    limpiarTemporizadores();
    setAccion(null);
    setVista("formulario");
    setSaliendo(false);
    setExito(null);
    setTexto("");
    setPostergar(false);
    setDiasPostergacion("");
    setErrorPlazo(null);
    setError(null);
    setEnviando(false);
    setCerrando(false);
    limpiar();
    limpiarAntecedentes();
    onPanelAbierto?.(false);
    if (completada && tipo) onAccionCompletada?.(tipo);
  }

  function cerrarConAnimacion() {
    limpiarTemporizadores();
    setSaliendo(true);
    // El desmontaje ocurre cuando termina la animación de salida (ver
    // onAnimationEnd). Este respaldo solo entra si el evento no llega, para
    // que el modal nunca quede colgado.
    const respaldo = window.setTimeout(finalizarCierre, 700);
    refTemporizadores.current.push(respaldo);
  }

  function abrir(nueva: Accion) {
    limpiarTemporizadores();
    refCompletada.current = false;
    setAccion(nueva);
    setVista("formulario");
    setSaliendo(false);
    setExito(null);
    setTexto("");
    setPostergar(false);
    setDiasPostergacion("");
    setErrorPlazo(null);
    setError(null);
    setCerrando(false);
    limpiar();
    limpiarAntecedentes();
    onPanelAbierto?.(true);
  }

  function cerrar() {
    if (enviando || cerrando || saliendo) return;
    cerrarConAnimacion();
  }

  async function confirmar() {
    if (!accion || enviando || procesando) return;

    if (accion.requiereTexto && !texto.trim()) {
      setError("Debes indicar un comentario.");
      return;
    }

    if (agregaPlazo && !diasValidos) {
      setErrorPlazo(
        `Indica un plazo entre 1 y ${diasMaximosPostergacion} días hábiles.`,
      );
      return;
    }

    setEnviando(true);
    setError(null);
    setErrorPlazo(null);
    const enviadas = fotos.map((foto) => ({ id: foto.id, nombre: foto.nombre }));
    const enviadasAdjuntos = adjuntos.map((adjunto) => ({
      id: adjunto.id,
      nombre: adjunto.nombre,
    }));

    try {
      const cuerpo = new FormData();
      cuerpo.set("tipo", accion.tipo);
      cuerpo.set("texto", texto);
      if (agregaPlazo) cuerpo.set("dias_postergacion", String(diasNumero));
      for (const foto of fotos) cuerpo.append("fotos", foto.archivo);
      for (const adjunto of adjuntos)
        cuerpo.append("adjuntos", adjunto.archivo, adjunto.nombre);

      const respuesta = await fetch(
        `/api/tickets/${encodeURIComponent(codigo)}/actuaciones`,
        { method: "POST", body: cuerpo },
      );

      if (respuesta.status === 201) {
        const creada = (await respuesta.json().catch(() => null)) as
          | ActuacionDTO
          | null;
        if (creada && typeof creada.id === "number") {
          // Aparece de inmediato en la bitácora, animada y resaltada,
          // pero sin desplazar la vista.
          puente?.notificar(mapearActuacion(creada), { desplazar: false });
        }
        router.refresh();
        refCompletada.current = true;
        // Tras la conformidad se ofrece cerrar el ticket, sin obligar a hacerlo.
        if (accion.tipo === "CONFORMIDAD") {
          setVista("preguntarCierre");
          return;
        }
        setExito(accion.exito);
        setVista("exito");
        const id = window.setTimeout(() => cerrarConAnimacion(), 2_200);
        refTemporizadores.current.push(id);
        return;
      }

      const cuerpoRespuesta = await respuesta.json().catch(() => null);

      if (respuesta.status === 400) {
        const erroresArchivos = erroresDeArchivos(
          cuerpoRespuesta,
          enviadas,
          enviadasAdjuntos,
        );
        marcarErroresFotos(erroresArchivos.fotos);
        marcarErroresAdjuntos(erroresArchivos.adjuntos);
        const general = mensajeGeneralDesdeCuerpo(cuerpoRespuesta);
        const mensajesPlazo = (
          cuerpoRespuesta as { dias_postergacion?: string[] } | null
        )?.dias_postergacion;

        if (general) {
          setError(general);
        } else if (mensajesPlazo?.length) {
          setError(mensajesPlazo.join(" "));
        } else if (!erroresArchivos.hay) {
          setError(
            "El servidor no aceptó los datos. Revisa el formulario e intenta nuevamente.",
          );
        }
        return;
      }

      setError(
        mensajeParaEstado(respuesta.status, cuerpoRespuesta, CONTEXTO_ACTUACION),
      );
    } catch {
      setError("No se pudo conectar con el servidor. Revisa tu conexión.");
    } finally {
      setEnviando(false);
    }
  }

  function dejarParaDespues() {
    if (cerrando || saliendo) return;
    cerrarConAnimacion();
  }

  async function cerrarAhora() {
    if (!accion || cerrando || enviando) return;

    setCerrando(true);
    setError(null);

    try {
      const cuerpo = new FormData();
      cuerpo.set("tipo", "CIERRE");
      cuerpo.set("texto", "Ticket cerrado al otorgar la conformidad.");

      const respuesta = await fetch(
        `/api/tickets/${encodeURIComponent(codigo)}/actuaciones`,
        { method: "POST", body: cuerpo },
      );

      if (respuesta.status === 201) {
        const creada = (await respuesta.json().catch(() => null)) as
          | ActuacionDTO
          | null;
        if (creada && typeof creada.id === "number") {
          puente?.notificar(mapearActuacion(creada), { desplazar: false });
        }
        router.refresh();
        setExito({
          titulo: "Ticket cerrado",
          detalle: "El cierre quedó registrado en la bitácora.",
        });
        setVista("exito");
        const id = window.setTimeout(() => cerrarConAnimacion(), 2_200);
        refTemporizadores.current.push(id);
        return;
      }

      const cuerpoRespuesta = await respuesta.json().catch(() => null);
      setError(
        mensajeParaEstado(respuesta.status, cuerpoRespuesta, CONTEXTO_ACTUACION),
      );
    } catch {
      setError("No se pudo conectar con el servidor. Revisa tu conexión.");
    } finally {
      setCerrando(false);
    }
  }

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        {acciones.map((item, indice) => (
          <Boton
            key={item.tipo}
            variant={!hayPrimaria && indice === 0 ? "primary" : item.variant}
            size="sm"
            icon={item.icono}
            onClick={() => abrir(item)}
          >
            {item.etiqueta}
          </Boton>
        ))}
      </div>

      {accion ? (
        <Dialogo
          etiqueta={accion.titulo}
          saliendo={saliendo}
          onCerrar={cerrar}
          onSalida={finalizarCierre}
          className="items-center justify-center bg-black/40 p-4"
        >
          <div
            className={`${
              saliendo ? "modal-panel-salida" : "modal-panel"
            } w-full max-w-md max-h-[calc(100dvh-2rem)] overflow-y-auto overscroll-contain rounded-xl border border-ink-200 bg-surface p-5 shadow-xl`}
          >
            {vista === "exito" && exito ? (
              <div className="flex flex-col items-center py-3 text-center">
                <InsigniaExito tamano="lg" />
                <h3
                  className="exito-aparece mt-3 text-sm font-semibold text-ink-900"
                  style={{ animationDelay: "80ms" }}
                >
                  {exito.titulo}
                </h3>
                <p
                  className="exito-aparece mt-1 text-sm text-ink-500"
                  style={{ animationDelay: "140ms" }}
                >
                  {exito.detalle}
                </p>
              </div>
            ) : vista === "preguntarCierre" ? (
              <div className="flex flex-col items-center py-3 text-center">
                <InsigniaExito tamano="lg" />
                <h3
                  className="exito-aparece mt-3 text-sm font-semibold text-ink-900"
                  style={{ animationDelay: "80ms" }}
                >
                  {accion.exito.titulo}
                </h3>
                <p
                  className="exito-aparece mt-1 text-sm text-ink-500"
                  style={{ animationDelay: "140ms" }}
                >
                  {accion.exito.detalle}
                </p>
                {error ? (
                  <p
                    role="alert"
                    className="mt-3 text-xs font-medium text-red-600"
                  >
                    {error}
                  </p>
                ) : null}
                <div className="mt-4 w-full rounded-lg border border-ink-200/80 bg-ink-50/60 p-3 text-left">
                  <p className="text-sm font-semibold text-ink-900">
                    ¿Quieres cerrar el ticket ahora?
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-ink-500">
                    Puedes cerrarlo ahora o dejarlo como subsanado conforme y
                    cerrarlo más adelante. Si luego lo necesitas, un usuario
                    autorizado podrá reabrirlo.
                  </p>
                </div>
                <div className="mt-4 flex w-full flex-wrap justify-end gap-2">
                  <Boton
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={dejarParaDespues}
                    disabled={cerrando}
                  >
                    Ahora no
                  </Boton>
                  <Boton
                    type="button"
                    size="sm"
                    onClick={cerrarAhora}
                    disabled={cerrando}
                  >
                    {cerrando ? "Cerrando…" : "Cerrar ticket ahora"}
                  </Boton>
                </div>
              </div>
            ) : (
              <>
                <h3 className="text-sm font-semibold text-ink-900">
                  {accion.titulo}
                </h3>
                <p className="mt-1 text-sm text-ink-500">
                  {accion.descripcion}
                </p>
                <textarea
                  value={texto}
                  onChange={(evento) => {
                    setTexto(evento.target.value);
                    if (error) setError(null);
                  }}
                  aria-label="Comentario"
                  maxLength={MAX_TEXTO_LARGO}
                  placeholder="Escribe un comentario…"
                  className="mt-3 h-24 w-full resize-none rounded-lg border border-ink-200/80 bg-surface px-3 py-2 text-sm text-ink-900 placeholder:text-ink-500 transition-colors focus:border-verde-500 focus:outline-none focus:ring-2 focus:ring-verde-500/25"
                />
                <p className="mt-1 text-right text-xs tabular-nums text-ink-400">
                  {texto.length} / {MAX_TEXTO_LARGO}
                </p>

                {esSolicitud ? (
                  <div className="mt-3 rounded-lg border border-ink-200/80 bg-ink-50/60 p-3">
                    <label className="flex cursor-pointer items-start gap-2 text-sm font-medium text-ink-800">
                      <input
                        type="checkbox"
                        className="mt-0.5 h-4 w-4 shrink-0 rounded border-ink-300 text-verde-600 focus:ring-verde-600 disabled:cursor-not-allowed disabled:opacity-70"
                        checked={vencido || postergar}
                        disabled={vencido}
                        onChange={(evento) => {
                          const marcado = evento.target.checked;
                          setPostergar(marcado);
                          if (marcado && !diasPostergacion) {
                            setDiasPostergacion("1");
                          }
                          if (error) setError(null);
                          if (errorPlazo) setErrorPlazo(null);
                        }}
                      />
                      <span className="min-w-0">
                        Agregar nuevo plazo
                        <span className="mt-0.5 block text-xs font-normal leading-relaxed text-ink-500">
                          {vencido
                            ? "El ticket está vencido: debes asignar un nuevo plazo para la subsanación."
                            : "Opcional. Amplía la fecha de vencimiento para la nueva subsanación."}
                        </span>
                      </span>
                    </label>

                    {vencido || postergar ? (
                      <div className="mt-3">
                        <Campo
                          label="Días hábiles"
                          nombre="dias_postergacion"
                          required={vencido}
                          error={errorPlazo ?? undefined}
                          hint={`Entre 1 y ${diasMaximosPostergacion} días hábiles desde hoy.`}
                        >
                          <CampoTexto
                            id="dias_postergacion"
                            name="dias_postergacion"
                            type="number"
                            inputMode="numeric"
                            min={1}
                            max={diasMaximosPostergacion}
                            required={vencido}
                            value={diasPostergacion}
                            onChange={(evento) => {
                              setDiasPostergacion(evento.target.value);
                              if (error) setError(null);
                              if (errorPlazo) setErrorPlazo(null);
                            }}
                            className="max-w-32"
                          />
                        </Campo>
                        {nuevaFecha ? (
                          <p className="mt-1.5 text-xs text-ink-500">
                            Nueva fecha de vencimiento:{" "}
                            <span className="font-medium text-ink-800">
                              {nuevaFecha}
                            </span>
                            {fechaVencimiento
                              ? ` · actual: ${fechaVencimiento}`
                              : ""}
                          </p>
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                ) : null}

                <CuadriculaFotos
                  fotos={fotos}
                  onQuitar={quitar}
                  errores={erroresFotos}
                />
                <ListaAdjuntosSeleccionados
                  adjuntos={adjuntos}
                  onQuitar={quitarAntecedente}
                  errores={erroresAdjuntos}
                />
                {procesando ? (
                  <p
                    role="status"
                    className="mt-2 text-xs font-medium text-ink-500"
                  >
                    Optimizando fotografías…
                  </p>
                ) : null}
                <AvisoFotos aviso={avisoFotos} />
                <AvisoFotos aviso={avisoAdjuntos} />

                {error ? (
                  <p
                    role="alert"
                    className="mt-2 text-xs font-medium text-red-600"
                  >
                    {error}
                  </p>
                ) : null}

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <BotonesAdjuntar onAgregar={agregar} />
                    <BotonAdjuntarAntecedentes onAgregar={agregarAntecedentes} />
                  </div>
                  <div className="flex gap-2">
                    <Boton
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={cerrar}
                      disabled={enviando}
                    >
                      Cancelar
                    </Boton>
                    <Boton
                      type="button"
                      size="sm"
                      onClick={confirmar}
                      disabled={enviando || procesando}
                    >
                      {enviando ? "Enviando…" : "Confirmar"}
                    </Boton>
                  </div>
                </div>
              </>
            )}
          </div>
        </Dialogo>
      ) : null}
    </>
  );
}
