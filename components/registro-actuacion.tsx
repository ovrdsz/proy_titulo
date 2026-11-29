"use client";

import { useEffect, useState, type FormEvent } from "react";

import { IconoEnviar } from "@/components/iconos";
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
import { iniciales } from "@/components/layout/iniciales";
import { Boton } from "@/components/ui/boton";
import { Dialogo } from "@/components/ui/dialogo";
import { InsigniaExito } from "@/components/ui/insignia-exito";
import type { EventoBitacora, TicketEstado } from "@/lib/datos";
import {
  erroresDeArchivos,
  mensajeGeneralDesdeCuerpo,
  mensajeParaEstado,
  type ContextoEnvio,
} from "@/lib/errores-envio";
import { MAX_TEXTO_LARGO } from "@/lib/limites";
import {
  ESTADOS_CERRADOS,
  mapearActuacion,
  type ActuacionDTO,
} from "@/lib/tickets";

const CONTEXTO_ACTUACION: ContextoEnvio = {
  registro: "los datos",
  permiso: "registrar esta actuación",
};

const ESTADOS_RESPUESTA: TicketEstado[] = [
  "ABIERTO",
  "REQUIERE_NUEVA_SUBSANACION",
  "VENCIDO",
];

interface RegistroActuacionProps {
  codigo: string;
  rol: "municipal" | "empresa";
  estado: TicketEstado;
  nombre: string;
  puedeRegistrar?: boolean;
  onEnviado?: (evento: EventoBitacora) => void;
}

export function RegistroActuacion({
  codigo,
  rol,
  estado,
  nombre,
  puedeRegistrar = true,
  onEnviado,
}: RegistroActuacionProps) {
  const [texto, setTexto] = useState("");
  const [comoRespuesta, setComoRespuesta] = useState(false);
  const [confirmando, setConfirmando] = useState(false);
  const [exitoRespuesta, setExitoRespuesta] = useState(false);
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

  useEffect(() => {
    if (!exitoRespuesta) return;
    const id = window.setTimeout(() => setExitoRespuesta(false), 2_200);
    return () => window.clearTimeout(id);
  }, [exitoRespuesta]);

  const esEmpresa = rol === "empresa";
  const puedeResponder = ESTADOS_RESPUESTA.includes(estado);
  // Conformado o cerrado, la única salida es la reapertura autorizada.
  const admiteActuaciones = !ESTADOS_CERRADOS.includes(estado);
  const permiteElegirTipo = esEmpresa && puedeResponder;
  const tipo = permiteElegirTipo && comoRespuesta ? "RESPUESTA" : "COMENTARIO";
  if (!puedeRegistrar || !admiteActuaciones) return null;

  async function enviar() {
    if (enviando || procesando) return;

    setEnviando(true);
    setError(null);
    const enviadas = fotos.map((foto) => ({ id: foto.id, nombre: foto.nombre }));
    const enviadasAdjuntos = adjuntos.map((adjunto) => ({
      id: adjunto.id,
      nombre: adjunto.nombre,
    }));

    try {
      const cuerpo = new FormData();
      cuerpo.set("tipo", tipo);
      cuerpo.set("texto", texto);
      for (const foto of fotos) cuerpo.append("fotos", foto.archivo);
      for (const adjunto of adjuntos)
        cuerpo.append("adjuntos", adjunto.archivo, adjunto.nombre);

      const respuesta = await fetch(
        `/api/tickets/${encodeURIComponent(codigo)}/actuaciones`,
        { method: "POST", body: cuerpo },
      );

      if (respuesta.status === 201) {
        setTexto("");
        setComoRespuesta(false);
        if (tipo === "RESPUESTA") setExitoRespuesta(true);
        limpiar();
        limpiarAntecedentes();
        const creada = (await respuesta.json().catch(() => null)) as
          | ActuacionDTO
          | null;
        if (creada && typeof creada.id === "number") {
          onEnviado?.(mapearActuacion(creada));
        }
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

  function manejarEnvio(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (enviando || procesando) return;

    if (!texto.trim() && fotos.length === 0 && adjuntos.length === 0) {
      setError(
        "Escribe un comentario o adjunta una fotografía o un antecedente.",
      );
      return;
    }

    if (tipo === "RESPUESTA") {
      setConfirmando(true);
      return;
    }

    void enviar();
  }

  return (
    <form
      onSubmit={manejarEnvio}
      className="mt-2 flex items-start gap-3 rounded-xl border border-verde-200 bg-verde-50/40 p-4"
    >
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-verde-600 text-xs font-semibold text-white">
        {iniciales(nombre)}
      </div>
      <div className="min-w-0 flex-1">
        <textarea
          value={texto}
          onChange={(evento) => {
            setTexto(evento.target.value);
            if (error) setError(null);
          }}
          placeholder={
            tipo === "RESPUESTA"
              ? "Registrar su respuesta con las acciones realizadas y adjuntar los antecedentes que las acrediten…"
              : "Registrar un avance o comentario en la bitácora…"
          }
          maxLength={MAX_TEXTO_LARGO}
          className="h-20 w-full resize-none rounded-lg border border-ink-200/80 bg-surface px-3 py-2 text-sm text-ink-900 placeholder:text-ink-500 transition-colors focus:border-verde-500 focus:outline-none focus:ring-2 focus:ring-verde-500/25"
        />
        <p className="mt-1 text-right text-xs tabular-nums text-ink-400">
          {texto.length} / {MAX_TEXTO_LARGO}
        </p>

        {permiteElegirTipo ? (
          <div className="mt-2 rounded-lg border-2 border-ink-200/80 bg-surface p-3">
            <label className="flex cursor-pointer items-start gap-2 text-sm font-medium text-ink-800">
              <input
                type="checkbox"
                checked={comoRespuesta}
                onChange={(evento) => setComoRespuesta(evento.target.checked)}
                className="mt-0.5 h-4 w-4 shrink-0 rounded border-ink-300 text-verde-600 focus:ring-verde-600"
              />
              <span className="min-w-0">
                Registrar como respuesta de subsanación
                <span className="mt-0.5 block text-xs font-normal leading-relaxed text-ink-500">
                  La respuesta acredita las acciones realizadas para subsanar la
                  observación.
                </span>
              </span>
            </label>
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

        {error ? (
          <p
            role="alert"
            className="mt-2 text-xs font-medium text-red-600"
          >
            {error}
          </p>
        ) : null}

        {procesando ? (
          <p role="status" className="mt-2 text-xs font-medium text-ink-500">
            Optimizando fotografías…
          </p>
        ) : null}

        <AvisoFotos aviso={avisoFotos} />
        <AvisoFotos aviso={avisoAdjuntos} />

        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <BotonesAdjuntar onAgregar={agregar} />
            <BotonAdjuntarAntecedentes onAgregar={agregarAntecedentes} />
          </div>
          <Boton
            type="submit"
            size="sm"
            disabled={enviando || procesando}
            icon={<IconoEnviar className="h-3.5 w-3.5" />}
          >
            {enviando
              ? "Enviando…"
              : tipo === "RESPUESTA"
                ? "Enviar respuesta de subsanación"
                : esEmpresa
                  ? "Registrar comentario"
                  : "Registrar en bitácora"}
          </Boton>
        </div>
      </div>

      {confirmando ? (
        <Dialogo
          etiqueta="Confirmar respuesta de subsanación"
          onCerrar={() => setConfirmando(false)}
          className="items-center justify-center bg-black/40 p-4"
        >
          <div className="modal-panel w-full max-w-md rounded-xl border-2 border-ink-200/90 bg-surface p-5 shadow-xl">
            <h3 className="text-sm font-bold text-ink-900">
              Enviar respuesta de subsanación
            </h3>
            <p className="mt-1 text-sm text-ink-500">
              ¿Confirmas que lo escrito quedará registrado como prueba para la
              subsanación de la observación?
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <Boton
                variant="ghost"
                size="sm"
                onClick={() => setConfirmando(false)}
              >
                Cancelar
              </Boton>
              <Boton
                size="sm"
                onClick={() => {
                  setConfirmando(false);
                  void enviar();
                }}
              >
                Sí, enviar respuesta
              </Boton>
            </div>
          </div>
        </Dialogo>
      ) : null}

      {exitoRespuesta ? (
        <Dialogo
          etiqueta="Respuesta enviada"
          onCerrar={() => setExitoRespuesta(false)}
          className="items-center justify-center bg-black/40 p-4"
        >
          <div className="modal-panel w-full max-w-md rounded-xl border-2 border-ink-200/90 bg-surface p-5 shadow-xl">
            <div className="flex flex-col items-center py-3 text-center">
              <InsigniaExito tamano="lg" />
              <h3
                className="exito-aparece mt-3 text-sm font-bold text-ink-900"
                style={{ animationDelay: "80ms" }}
              >
                Respuesta enviada
              </h3>
              <p
                className="exito-aparece mt-1 text-sm text-ink-500"
                style={{ animationDelay: "140ms" }}
              >
                La respuesta de subsanación quedó registrada en la bitácora.
              </p>
            </div>
          </div>
        </Dialogo>
      ) : null}
    </form>
  );
}
