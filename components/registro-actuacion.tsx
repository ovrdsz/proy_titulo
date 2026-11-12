"use client";

import { useState, type FormEvent } from "react";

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
import { Boton } from "@/components/ui/boton";
import { Selector } from "@/components/ui/selector";
import type { EventoBitacora, TicketEstado } from "@/lib/datos";
import {
  erroresDeArchivos,
  mensajeGeneralDesdeCuerpo,
  mensajeParaEstado,
  type ContextoEnvio,
} from "@/lib/errores-envio";
import { MAX_TEXTO_LARGO } from "@/lib/limites";
import { mapearActuacion, type ActuacionDTO } from "@/lib/tickets";

const CONTEXTO_ACTUACION: ContextoEnvio = {
  registro: "los datos",
  permiso: "registrar esta actuación",
};

const ESTADOS_RESPUESTA: TicketEstado[] = [
  "ABIERTO",
  "RESPONDIDO",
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

function iniciales(nombre: string): string {
  return nombre
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((parte) => parte[0]?.toUpperCase() ?? "")
    .join("");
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
  const [tipoEmpresa, setTipoEmpresa] = useState<"RESPUESTA" | "COMENTARIO">(
    "RESPUESTA",
  );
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

  const esEmpresa = rol === "empresa";
  const puedeResponder = ESTADOS_RESPUESTA.includes(estado);
  // El supervisor asignado puede comentar mientras el ticket no esté cerrado;
  // responder solo en los estados que admiten respuesta.
  const tipo = esEmpresa && puedeResponder ? tipoEmpresa : "COMENTARIO";
  if (!puedeRegistrar || estado === "CERRADO") return null;

  async function manejarEnvio(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (enviando || procesando) return;

    if (!texto.trim() && fotos.length === 0 && adjuntos.length === 0) {
      setError(
        "Escribe un comentario o adjunta una fotografía o un antecedente.",
      );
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

  return (
    <form
      onSubmit={manejarEnvio}
      className="mt-2 flex items-start gap-3 rounded-xl border border-verde-200 bg-verde-50/40 p-4"
    >
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-verde-600 text-[11px] font-semibold text-white">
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

        {error ? (
          <p
            role="alert"
            className="mt-2 text-[11px] font-medium text-red-600"
          >
            {error}
          </p>
        ) : null}

        {procesando ? (
          <p role="status" className="mt-2 text-[11px] font-medium text-ink-500">
            Optimizando fotografías…
          </p>
        ) : null}

        <AvisoFotos aviso={avisoFotos} />
        <AvisoFotos aviso={avisoAdjuntos} />

        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <BotonesAdjuntar onAgregar={agregar} />
            <BotonAdjuntarAntecedentes onAgregar={agregarAntecedentes} />
            {esEmpresa && puedeResponder ? (
              <div className="w-36">
                <Selector
                  aria-label="Tipo de actuación"
                  value={tipo}
                  onChange={(evento) =>
                    setTipoEmpresa(
                      evento.target.value as "RESPUESTA" | "COMENTARIO",
                    )
                  }
                  className="min-h-8 py-1 text-xs"
                >
                  <option value="RESPUESTA">Respuesta</option>
                  <option value="COMENTARIO">Comentario</option>
                </Selector>
              </div>
            ) : null}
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
                ? "Responder"
                : "Registrar en bitácora"}
          </Boton>
        </div>
      </div>
    </form>
  );
}
