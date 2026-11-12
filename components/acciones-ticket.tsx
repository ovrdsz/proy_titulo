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
import { Dialogo } from "@/components/ui/dialogo";
import { InsigniaExito } from "@/components/ui/insignia-exito";
import {
  erroresDeArchivos,
  mensajeGeneralDesdeCuerpo,
  mensajeParaEstado,
  type ContextoEnvio,
} from "@/lib/errores-envio";
import { MAX_TEXTO_LARGO } from "@/lib/limites";
import { mapearActuacion, type ActuacionDTO } from "@/lib/tickets";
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
      variant: "secondary",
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
      variant: "ghost",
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
}

export function AccionesTicket({
  codigo,
  accionesPermitidas,
  puedeParticipar,
}: AccionesTicketProps) {
  const router = useRouter();
  const puente = usePuenteActuaciones();
  const [accion, setAccion] = useState<Accion | null>(null);
  const [vista, setVista] = useState<"formulario" | "exito">("formulario");
  const [saliendo, setSaliendo] = useState(false);
  const [exito, setExito] = useState<Exito | null>(null);
  const [texto, setTexto] = useState("");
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
  const [error, setError] = useState<string | null>(null);
  const refTemporizadores = useRef<number[]>([]);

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

  function limpiarTemporizadores() {
    refTemporizadores.current.forEach((id) => window.clearTimeout(id));
    refTemporizadores.current = [];
  }

  function finalizarCierre() {
    limpiarTemporizadores();
    setAccion(null);
    setVista("formulario");
    setSaliendo(false);
    setExito(null);
    setTexto("");
    setError(null);
    limpiar();
    limpiarAntecedentes();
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
    setAccion(nueva);
    setVista("formulario");
    setSaliendo(false);
    setExito(null);
    setTexto("");
    setError(null);
    limpiar();
    limpiarAntecedentes();
  }

  function cerrar() {
    if (enviando || saliendo) return;
    cerrarConAnimacion();
  }

  async function confirmar() {
    if (!accion || enviando || procesando) return;

    if (accion.requiereTexto && !texto.trim()) {
      setError("Debes indicar un comentario.");
      return;
    }

    setEnviando(true);
    setError(null);
    const enviadas = fotos.map((foto) => ({ id: foto.id, nombre: foto.nombre }));
    const enviadasAdjuntos = adjuntos.map((adjunto) => ({
      id: adjunto.id,
      nombre: adjunto.nombre,
    }));

    try {
      const cuerpo = new FormData();
      cuerpo.set("tipo", accion.tipo);
      cuerpo.set("texto", texto);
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

        if (general) {
          setError(general);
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

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        {acciones.map((item) => (
          <Boton
            key={item.tipo}
            variant={item.variant}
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
            } w-full max-w-md rounded-xl border border-ink-200 bg-surface p-5 shadow-xl`}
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
                  className="exito-aparece mt-1 text-[12px] text-ink-500"
                  style={{ animationDelay: "140ms" }}
                >
                  {exito.detalle}
                </p>
              </div>
            ) : (
              <>
                <h3 className="text-sm font-semibold text-ink-900">
                  {accion.titulo}
                </h3>
                <p className="mt-1 text-[12px] text-ink-500">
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
                <p className="mt-1 text-right text-[10px] tabular-nums text-ink-400">
                  {texto.length} / {MAX_TEXTO_LARGO}
                </p>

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
                    className="mt-2 text-[11px] font-medium text-ink-500"
                  >
                    Optimizando fotografías…
                  </p>
                ) : null}
                <AvisoFotos aviso={avisoFotos} />
                <AvisoFotos aviso={avisoAdjuntos} />

                {error ? (
                  <p
                    role="alert"
                    className="mt-2 text-[11px] font-medium text-red-600"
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
