"use client";

import { useRouter } from "next/navigation";
import {
  Fragment,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { ConfiguracionAvisosContrato } from "@/components/admin/configuracion-avisos-contrato";
import { ConfiguracionCodigoContrato } from "@/components/admin/configuracion-codigo-contrato";
import { ConfiguracionAvisosTicket } from "@/components/admin/configuracion-avisos-ticket";
import { ConfiguracionEdicionTicket } from "@/components/admin/configuracion-edicion-ticket";
import { ConfiguracionPostergacion } from "@/components/admin/configuracion-postergacion";
import { ConfirmarEliminacion } from "@/components/admin/confirmar-eliminacion";
import { InterruptorFechaHora } from "@/components/admin/interruptor-fecha-hora";
import { ModalResultado } from "@/components/admin/modal-resultado";
import {
  IconoAjustes,
  IconoBasura,
  IconoCerrar,
  IconoCorreo,
  IconoEdificio,
  IconoLapiz,
  IconoMas,
  IconoPortapapeles,
  IconoUsuarios,
} from "@/components/iconos";
import { Boton } from "@/components/ui/boton";
import { Campo, CampoTexto } from "@/components/ui/campo";
import { Dialogo } from "@/components/ui/dialogo";
import { Selector } from "@/components/ui/selector";
import { Chip } from "@/components/ui/chip";
import {
  Tabla,
  TablaCabecera,
  TablaCelda,
  TablaCuerpo,
  TablaEncabezado,
  TablaFila,
} from "@/components/ui/tabla";
import { Tarjeta } from "@/components/ui/tarjeta";
import {
  CARGOS_MUNICIPALES,
  type AreaAdmin,
  type DatosAdmin,
  type EmpresaAdmin,
} from "@/lib/admin";
import { mapearErroresBackend } from "@/lib/contratos";
import { mensajeParaEstado } from "@/lib/errores-envio";
import {
  MAX_CORREO,
  MAX_CORREO_DESTINATARIO,
  MAX_DIRECCION,
  MAX_NOMBRE,
  MAX_NOMBRE_EMPRESA,
  MAX_PASSWORD,
  MAX_PRIORIDAD,
  MAX_RUT,
  MAX_TELEFONO,
} from "@/lib/limites";
import { formatearRut, validarRut } from "@/lib/rut";

type Fila = Record<string, unknown>;
type TipoCampo =
  | "text"
  | "number"
  | "date"
  | "email"
  | "password"
  | "checkbox"
  | "select"
  | "areas"
  | "rut";

interface CampoFormulario {
  nombre: string;
  label: string;
  tipo?: TipoCampo;
  requerido?: boolean;
  requeridoSi?: (valores: Fila) => boolean;
  visibleSi?: (valores: Fila, fila?: Fila | null) => boolean;
  soloCreacion?: boolean;
  soloAlta?: boolean;
  opciones?: {
    valor: string;
    label: string;
    grupo?: string;
    deshabilitada?: boolean;
  }[];
  ayuda?: string;
  nuloSiVacio?: boolean;
  maxLength?: number;
  min?: number;
  extraer?: (fila: Fila) => unknown;
  alEnviar?: (valor: unknown, valores: Fila) => Fila;
}

interface Columna {
  label: string;
  valor: (fila: Fila) => ReactNode;
  className?: string;
  /* En la ficha móvil: columna que encabeza el registro. */
  principal?: boolean;
  /* En la ficha móvil: ocupa las dos columnas de metadatos. */
  completa?: boolean;
}

interface SeccionProps {
  id: string;
  titulo: string;
  descripcion?: string;
  etiquetaNuevo: string;
  recurso: string;
  filas: object[];
  columnas: Columna[];
  campos: CampoFormulario[];
  idDe: (fila: Fila) => string | number;
  iniciales: Record<string, unknown>;
  fijos?: Record<string, unknown>;
  contexto?: { registro: string; permiso: string };
  limite?: number;
  eliminable?: boolean;
  anchos?: string[];
  oculto?: boolean;
  accionExtra?: (fila: Fila) => ReactNode;
  mensajeCreado?: string;
}

const CONTEXTO = {
  registro: "el registro",
  permiso: "administrar la configuración",
};

function columnasFijas(anchos?: string[]) {
  if (!anchos) return null;
  return (
    <colgroup>
      {anchos.map((ancho, indice) => (
        <col key={indice} style={ancho ? { width: ancho } : undefined} />
      ))}
      <col style={{ width: "5.75rem" }} />
    </colgroup>
  );
}

function EstadoChip({ activo }: { activo: boolean }) {
  return (
    <Chip
      className={
        activo
          ? "border-verde-100 bg-verde-50 text-verde"
          : "border-ink-200 bg-ink-100 text-ink-500"
      }
    >
      {activo ? "ACTIVO" : "INACTIVO"}
    </Chip>
  );
}

function valoresDeFila(campos: CampoFormulario[], fila: Fila): Fila {
  return Object.fromEntries(
    campos.map((campo) => [
      campo.nombre,
      campo.extraer ? campo.extraer(fila) : (fila[campo.nombre] ?? ""),
    ]),
  );
}

function construirCuerpo(
  campos: CampoFormulario[],
  valores: Fila,
  esCreacion: boolean,
  fijos?: Record<string, unknown>,
  fila?: Fila | null,
): Fila {
  const cuerpo: Fila = { ...fijos };
  for (const campo of campos) {
    if (campo.soloAlta && !esCreacion) continue;
    if (campo.visibleSi && !campo.visibleSi(valores, fila)) continue;
    const bruto = valores[campo.nombre];
    if (Array.isArray(bruto)) {
      cuerpo[campo.nombre] = bruto.map(String);
      continue;
    }
    if (campo.soloCreacion && !esCreacion) {
      if (String(bruto ?? "").trim() === "") continue;
    }
    if (campo.alEnviar) {
      Object.assign(cuerpo, campo.alEnviar(bruto, valores));
      continue;
    }
    let valor: unknown =
      campo.tipo === "checkbox"
        ? Boolean(bruto)
        : campo.tipo === "number"
          ? Number(bruto)
          : String(bruto ?? "").trim();
    if (campo.nuloSiVacio && valor === "") valor = null;
    cuerpo[campo.nombre] = valor;
  }
  return cuerpo;
}

function SeccionCatalogo({
  id,
  titulo,
  descripcion,
  etiquetaNuevo,
  recurso,
  filas,
  columnas,
  campos,
  idDe,
  iniciales,
  fijos,
  contexto = CONTEXTO,
  limite,
  eliminable = false,
  anchos,
  oculto = false,
  accionExtra,
  mensajeCreado,
}: SeccionProps) {
  const router = useRouter();
  const [abierta, setAbierta] = useState(false);
  const [saliendo, setSaliendo] = useState(false);
  const [filaEditada, setFilaEditada] = useState<Fila | null>(null);
  const [valores, setValores] = useState<Fila>(iniciales);
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
  const [filaAEliminar, setFilaAEliminar] = useState<Fila | null>(null);
  const [guardado, setGuardado] = useState<"creado" | "editado" | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [mostrarTodo, setMostrarTodo] = useState(false);
  const [ocultando, setOcultando] = useState(false);
  const refCierre = useRef<number | null>(null);
  const refOcultar = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (refCierre.current !== null) window.clearTimeout(refCierre.current);
      if (refOcultar.current !== null) window.clearTimeout(refOcultar.current);
    },
    [],
  );

  const esCreacion = filaEditada === null;
  const lista = filas as Fila[];
  const visibles = limite ? lista.slice(0, limite) : lista;
  const extra = limite ? lista.slice(limite) : [];

  function finalizarOcultar() {
    if (refOcultar.current !== null) {
      window.clearTimeout(refOcultar.current);
      refOcultar.current = null;
    }
    setMostrarTodo(false);
    setOcultando(false);
  }

  function ocultar() {
    if (ocultando) return;
    setOcultando(true);
    // Respaldo por si el evento de animación no llega.
    refOcultar.current = window.setTimeout(finalizarOcultar, 400);
  }

  function eliminar(fila: Fila) {
    setFilaAEliminar(fila);
  }

  function cancelarCierre() {
    if (refCierre.current !== null) {
      window.clearTimeout(refCierre.current);
      refCierre.current = null;
    }
    setSaliendo(false);
  }

  function abrirNuevo() {
    cancelarCierre();
    setFilaEditada(null);
    setValores(iniciales);
    setErrores({});
    setErrorGeneral(null);
    setAbierta(true);
  }

  function abrirEdicion(fila: Fila) {
    cancelarCierre();
    setFilaEditada(fila);
    setValores(valoresDeFila(campos, fila));
    setErrores({});
    setErrorGeneral(null);
    setAbierta(true);
  }

  function finalizarCierre() {
    cancelarCierre();
    setAbierta(false);
    setFilaEditada(null);
  }

  function cerrar() {
    if (saliendo) return;
    setSaliendo(true);
    // El desmontaje ocurre cuando termina la animación de salida (ver
    // onAnimationEnd). Este respaldo solo entra si el evento no llega, para
    // que el formulario nunca quede colgado.
    refCierre.current = window.setTimeout(finalizarCierre, 400);
  }

  function actualizar(nombre: string, valor: unknown) {
    setValores((previos) => ({ ...previos, [nombre]: valor }));
    setErrores((previos) => {
      const siguientes = { ...previos };
      delete siguientes[nombre];
      for (const campo of campos) {
        const siguientesValores = { ...valores, [nombre]: valor };
        if (
          (campo.visibleSi && !campo.visibleSi(siguientesValores, filaEditada)) ||
          (campo.requeridoSi && !campo.requeridoSi(siguientesValores))
        ) {
          delete siguientes[campo.nombre];
        }
      }
      return siguientes;
    });
  }

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setErrorGeneral(null);

    const erroresCampo: Record<string, string> = {};
    for (const campo of campos) {
      if (campo.visibleSi && !campo.visibleSi(valores, filaEditada)) continue;
      const bruto = valores[campo.nombre];
      const vacio = Array.isArray(bruto)
        ? bruto.length === 0
        : String(bruto ?? "").trim() === "";
      const valor = String(bruto ?? "").trim();
      if (
        (campo.requerido ||
          campo.requeridoSi?.(valores) ||
          (campo.soloCreacion && esCreacion)) &&
        vacio
      ) {
        erroresCampo[campo.nombre] =
          campo.soloCreacion && esCreacion
            ? "Define una contraseña inicial."
            : "Este campo es obligatorio.";
      } else if (campo.tipo === "rut" && valor !== "" && !validarRut(valor)) {
        erroresCampo[campo.nombre] = "RUT inválido.";
      } else if (
        campo.tipo === "number" &&
        campo.min !== undefined &&
        !Number.isNaN(Number(valor)) &&
        Number(valor) < campo.min
      ) {
        erroresCampo[campo.nombre] = `El valor mínimo es ${campo.min}.`;
      }
    }
    if (Object.keys(erroresCampo).length > 0) {
      setErrores(erroresCampo);
      return;
    }

    setEnviando(true);
    try {
      const ruta = filaEditada
        ? `${recurso}/${encodeURIComponent(String(idDe(filaEditada)))}`
        : recurso;
      const respuesta = await fetch(ruta, {
        method: filaEditada ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          construirCuerpo(campos, valores, esCreacion, fijos, filaEditada),
        ),
      });
      const cuerpo = await respuesta.json().catch(() => null);

      if (!respuesta.ok) {
        const claves = Object.fromEntries(
          campos.map((campo) => [campo.nombre, campo.nombre]),
        );
        const mapeados = mapearErroresBackend(cuerpo, claves);
        setErrores(mapeados);
        if (!mapeados.general) {
          setErrorGeneral(mensajeParaEstado(respuesta.status, cuerpo, contexto));
        }
        return;
      }

      cerrar();
      setGuardado(filaEditada ? "editado" : "creado");
      router.refresh();
    } catch {
      setErrorGeneral("No se pudo conectar con el servidor. Revisa tu conexión.");
    } finally {
      setEnviando(false);
    }
  }

  function filaDe(fila: Fila) {
    return (
      <TablaFila key={String(idDe(fila))}>
        {columnas.map((columna) => (
          <TablaCelda
            key={columna.label}
            className={[
              columna.className,
              columna.principal ? "ficha-titulo" : "",
              columna.completa ? "ficha-completa" : "",
            ]
              .filter(Boolean)
              .join(" ")}
            dataLabel={columna.principal ? undefined : columna.label}
          >
            {columna.valor(fila)}
          </TablaCelda>
        ))}
        <TablaCelda className="ficha-acciones">
          <div className="flex items-center justify-end gap-1">
            {accionExtra?.(fila)}
            <button
              type="button"
              aria-label={`Editar ${titulo}`}
              onClick={() => abrirEdicion(fila)}
              className="flex h-8 w-8 items-center justify-center rounded-md text-ink-400 transition-colors hover:bg-ink-100 hover:text-ink-700"
            >
              <IconoLapiz className="h-3.5 w-3.5" />
            </button>
            {eliminable ? (
              <button
                type="button"
                aria-label={`Eliminar ${titulo}`}
                onClick={() => eliminar(fila)}
                className="flex h-8 w-8 items-center justify-center rounded-md text-ink-400 transition-colors hover:bg-red-50 hover:text-red-600"
              >
                <IconoBasura className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </div>
        </TablaCelda>
      </TablaFila>
    );
  }

  return (
    <section id={id} hidden={oculto} className="scroll-mt-20">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-bold tracking-tight text-ink-900">
              {titulo}
            </h2>
            <Chip className="border-ink-200 bg-ink-50 text-ink-500">
              {filas.length}
            </Chip>
          </div>
          {descripcion ? (
            <p className="mt-0.5 max-w-2xl text-sm text-ink-500">
              {descripcion}
            </p>
          ) : null}
        </div>
        <Boton
          type="button"
          variant="secondary"
          size="sm"
          className="max-sm:min-h-10 max-sm:w-full"
          onClick={abrirNuevo}
          icon={<IconoMas className="h-3.5 w-3.5" />}
        >
          {etiquetaNuevo}
        </Boton>
      </div>

      <Tarjeta className="overflow-hidden fichas-lista">
        {lista.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-ink-400">
            Sin registros
          </p>
        ) : (
          <>
            <Tabla fija={Boolean(anchos)}>
              {columnasFijas(anchos)}
              <TablaCabecera>
                <TablaFila>
                  {columnas.map((columna) => (
                    <TablaEncabezado key={columna.label}>
                      {columna.label}
                    </TablaEncabezado>
                  ))}
                  <TablaEncabezado className="w-16">
                    <span className="sr-only">Acciones</span>
                  </TablaEncabezado>
                </TablaFila>
              </TablaCabecera>
              <TablaCuerpo>
                {visibles.map((fila) => filaDe(fila))}
              </TablaCuerpo>
            </Tabla>
            {limite && extra.length > 0 && mostrarTodo ? (
              <div
                className={`form-admin ${
                  ocultando ? "form-admin-salida" : "form-admin-entrada"
                }`}
                onAnimationEnd={(evento) => {
                  if (ocultando && evento.target === evento.currentTarget) {
                    finalizarOcultar();
                  }
                }}
              >
                <div className="min-h-0 overflow-hidden">
                  <Tabla fija={Boolean(anchos)}>
                    {columnasFijas(anchos)}
                    <TablaCuerpo className="border-t border-ink-100">
                      {extra.map((fila) => filaDe(fila))}
                    </TablaCuerpo>
                  </Tabla>
                </div>
              </div>
            ) : null}
          </>
        )}
        {limite && extra.length > 0 ? (
          <div className="border-t border-ink-200/70 p-2">
            {mostrarTodo ? (
              <Boton
                type="button"
                variant="ghost"
                size="sm"
                className="w-full"
                disabled={ocultando}
                onClick={ocultar}
              >
                Ocultar
              </Boton>
            ) : (
              <Boton
                type="button"
                variant="ghost"
                size="sm"
                className="w-full"
                onClick={() => setMostrarTodo(true)}
              >
                Cargar más
              </Boton>
            )}
          </div>
        ) : null}
      </Tarjeta>

      {filaAEliminar ? (
        <ConfirmarEliminacion
          titulo={titulo}
          recurso={recurso}
          id={idDe(filaAEliminar)}
          onCerrar={() => setFilaAEliminar(null)}
          onEliminado={() => {
            if (
              filaEditada &&
              String(idDe(filaEditada)) === String(idDe(filaAEliminar))
            ) {
              finalizarCierre();
            }
            router.refresh();
          }}
        />
      ) : null}

      {guardado ? (
        <ModalResultado
          variante="exito"
          titulo={guardado === "creado" ? "Registro creado" : "Cambios guardados"}
          detalle={
            guardado === "creado"
              ? (mensajeCreado ?? "El registro se creó correctamente.")
              : "Los cambios se guardaron correctamente."
          }
          autoCerrar={2_200}
          onCerrar={() => setGuardado(null)}
        />
      ) : null}

      {abierta ? (
        <Dialogo
          etiqueta={
            esCreacion ? etiquetaNuevo : `Editar ${titulo.toLowerCase()}`
          }
          saliendo={saliendo}
          onCerrar={cerrar}
          onSalida={finalizarCierre}
          className="items-center justify-center bg-black/40 p-4"
        >
          <div
            className={`${
              saliendo ? "modal-panel-salida" : "modal-panel"
            } flex max-h-[calc(100dvh-2rem)] w-full max-w-lg flex-col overflow-hidden rounded-xl border border-ink-200 bg-surface shadow-xl`}
          >
            <div className="flex items-start justify-between gap-3 border-b border-ink-100 px-4 py-3 sm:px-5">
              <p className="text-sm font-bold text-ink-900">
                {esCreacion ? etiquetaNuevo : `Editar ${titulo.toLowerCase()}`}
              </p>
              <button
                type="button"
                aria-label="Cerrar formulario"
                onClick={cerrar}
                className="-mr-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-ink-400 transition-colors hover:bg-ink-100 hover:text-ink-700"
              >
                <IconoCerrar className="h-4 w-4" />
              </button>
            </div>
            <form
              onSubmit={enviar}
              noValidate
              className="flex min-h-0 flex-1 flex-col"
            >
              <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-5">
                {errorGeneral ? (
                  <p
                    role="alert"
                    className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-700"
                  >
                    {errorGeneral}
                  </p>
                ) : null}
                <div className="grid gap-3 sm:grid-cols-2">
                  {campos
                    .filter(
                      (campo) =>
                        (!campo.soloAlta || esCreacion) &&
                        (!campo.visibleSi ||
                          campo.visibleSi(valores, filaEditada)),
                    )
                    .map((campo) =>
                      campo.tipo === "checkbox" ? (
                        <label
                          key={campo.nombre}
                          className="flex items-start gap-2 text-sm text-ink-700"
                        >
                          <input
                            type="checkbox"
                            className="mt-0.5 h-4 w-4 rounded border-ink-300"
                            checked={Boolean(valores[campo.nombre])}
                            onChange={(evento) =>
                              actualizar(campo.nombre, evento.target.checked)
                            }
                          />
                          {campo.label}
                        </label>
                      ) : (
                        <Campo
                          key={campo.nombre}
                          label={campo.label}
                          grupo={campo.tipo === "areas"}
                          required={
                            campo.requerido ||
                            campo.requeridoSi?.(valores) ||
                            (campo.soloCreacion && esCreacion)
                          }
                          hint={campo.ayuda}
                          error={errores[campo.nombre]}
                        >
                          {campo.tipo === "select" ? (
                            <Selector
                              value={String(valores[campo.nombre] ?? "")}
                              onChange={(evento) =>
                                actualizar(campo.nombre, evento.target.value)
                              }
                            >
                              <option value="">Seleccionar…</option>
                              {(campo.opciones ?? []).map((opcion, indice) => {
                                const anterior =
                                  campo.opciones?.[indice - 1]?.grupo;
                                const opcionJsx = (
                                  <option
                                    key={opcion.valor}
                                    value={opcion.valor}
                                    disabled={opcion.deshabilitada}
                                  >
                                    {opcion.label}
                                  </option>
                                );
                                if (!opcion.grupo) {
                                  return opcionJsx;
                                }
                                if (opcion.grupo !== anterior) {
                                  const delGrupo = (
                                    campo.opciones ?? []
                                  ).filter(
                                    (item) => item.grupo === opcion.grupo,
                                  );
                                  return (
                                    <optgroup
                                      key={opcion.grupo}
                                      label={opcion.grupo}
                                    >
                                      {delGrupo.map((item) => (
                                        <option
                                          key={item.valor}
                                          value={item.valor}
                                          disabled={item.deshabilitada}
                                        >
                                          {item.label}
                                        </option>
                                      ))}
                                    </optgroup>
                                  );
                                }
                                return <Fragment key={opcion.valor} />;
                              })}
                            </Selector>
                          ) : campo.tipo === "areas" ? (
                            <div className="grid gap-1.5 py-1">
                              {(campo.opciones ?? []).map((opcion) => {
                                const actuales = Array.isArray(
                                  valores[campo.nombre],
                                )
                                  ? (valores[campo.nombre] as string[])
                                  : [];
                                return (
                                  <label
                                    key={opcion.valor}
                                    className="flex items-center gap-2 text-sm text-ink-700"
                                  >
                                    <input
                                      type="checkbox"
                                      className="h-4 w-4 rounded border-ink-300"
                                      checked={actuales.includes(opcion.valor)}
                                      disabled={opcion.deshabilitada}
                                      onChange={(evento) =>
                                        actualizar(
                                          campo.nombre,
                                          evento.target.checked
                                            ? [...actuales, opcion.valor]
                                            : actuales.filter(
                                                (valor) => valor !== opcion.valor,
                                              ),
                                        )
                                      }
                                    />
                                    {opcion.label}
                                  </label>
                                );
                              })}
                            </div>
                          ) : (
                            <CampoTexto
                              type={
                                campo.tipo === "rut"
                                  ? "text"
                                  : (campo.tipo ?? "text")
                              }
                              maxLength={campo.maxLength}
                              min={
                                campo.tipo === "number" ? campo.min : undefined
                              }
                              value={String(valores[campo.nombre] ?? "")}
                              placeholder={
                                campo.tipo === "password" && !esCreacion
                                  ? "Sin cambios"
                                  : campo.tipo === "rut"
                                    ? "12.345.678-9"
                                    : undefined
                              }
                              onChange={(evento) =>
                                actualizar(
                                  campo.nombre,
                                  campo.tipo === "rut"
                                    ? formatearRut(evento.target.value)
                                    : evento.target.value,
                                )
                              }
                            />
                          )}
                        </Campo>
                      ),
                    )}
                </div>
              </div>
              <div className="flex justify-end gap-2 border-t border-ink-100 px-4 py-3 sm:px-5">
                <Boton type="button" variant="ghost" size="sm" onClick={cerrar}>
                  Cancelar
                </Boton>
                <Boton type="submit" size="sm" disabled={enviando}>
                  {enviando ? "Guardando…" : "Guardar"}
                </Boton>
              </div>
            </form>
          </div>
        </Dialogo>
      ) : null}
    </section>
  );
}

const estado = (clave: string): Columna => ({
  label: "Estado",
  valor: (fila) => <EstadoChip activo={fila[clave] === true} />,
});

const estadoSupervisor: Columna = {
  label: "Estado",
  valor: (fila) =>
    fila.invitacion_pendiente && fila.is_active ? (
      <Chip className="border-amber-200 bg-amber-50 text-amber-800">
        PENDIENTE
      </Chip>
    ) : (
      <EstadoChip activo={fila.is_active === true} />
    ),
};

function ReenviarInvitacion({ id, nombre }: { id: number; nombre: string }) {
  const [enviando, setEnviando] = useState(false);
  const [resultado, setResultado] = useState<{
    variante: "exito" | "error";
    detalle: string;
  } | null>(null);

  async function reenviar() {
    setEnviando(true);
    try {
      const respuesta = await fetch(`/api/admin/usuarios/${id}/invitacion`, {
        method: "POST",
      });
      const cuerpo = await respuesta.json().catch(() => null);
      if (!respuesta.ok) {
        setResultado({
          variante: "error",
          detalle:
            typeof cuerpo?.detail === "string"
              ? cuerpo.detail
              : "No se pudo reenviar la invitación. Intenta nuevamente.",
        });
        return;
      }
      setResultado({
        variante: "exito",
        detalle: "El supervisor recibirá un nuevo correo con el enlace.",
      });
    } catch {
      setResultado({
        variante: "error",
        detalle: "No se pudo conectar con el servidor. Revisa tu conexión.",
      });
    } finally {
      setEnviando(false);
    }
  }

  return (
    <>
      <button
        type="button"
        aria-label={`Reenviar invitación a ${nombre}`}
        title="Reenviar invitación"
        disabled={enviando}
        onClick={reenviar}
        className="flex h-8 w-8 items-center justify-center rounded-md text-ink-400 transition-colors hover:bg-verde-50 hover:text-verde-700 disabled:opacity-50"
      >
        <IconoCorreo className="h-3.5 w-3.5" />
      </button>
      {resultado ? (
        <ModalResultado
          variante={resultado.variante}
          titulo={
            resultado.variante === "exito"
              ? "Invitación enviada"
              : "No se pudo reenviar"
          }
          detalle={resultado.detalle}
          autoCerrar={resultado.variante === "exito" ? 2_200 : 0}
          onCerrar={() => setResultado(null)}
        />
      ) : null}
    </>
  );
}

const texto = (clave: string, max = "") => ({
  valor: (fila: Fila) => {
    const valor = String(fila[clave] ?? "");
    return (
      <span
        className={`text-sm text-ink-600 ${max ? `block ${max} truncate` : ""}`}
        title={valor || undefined}
      >
        {valor || "—"}
      </span>
    );
  },
});

const nombreFila = (clave: string): Columna => ({
  label: "Nombre",
  principal: true,
  valor: (fila) => {
    const valor = String(fila[clave] ?? "");
    return (
      <span className="block truncate text-sm font-bold text-ink-800" title={valor}>
        {valor}
      </span>
    );
  },
});

export function PanelAdmin({
  datos,
  esDirector = false,
  usuarioId,
}: {
  datos: DatosAdmin;
  esDirector?: boolean;
  usuarioId?: number;
}) {
  const [activa, setActiva] = useState<IdSeccion>(
    esDirector ? "empresas" : "usuarios",
  );
  const permitidas = esDirector ? SECCIONES_DIRECTOR : null;
  const grupos = permitidas
    ? GRUPOS.map((grupo) => ({
        ...grupo,
        secciones: grupo.secciones.filter((seccion) =>
          permitidas.includes(seccion.id),
        ),
      })).filter((grupo) => grupo.secciones.length > 0)
    : GRUPOS;

  useEffect(() => {
    const aplicarHash = () => {
      const id = window.location.hash.slice(1);
      if (!esIdSeccion(id)) return;
      if (permitidas && !permitidas.includes(id)) return;
      setActiva(id);
    };
    aplicarHash();
    window.addEventListener("hashchange", aplicarHash);
    return () => window.removeEventListener("hashchange", aplicarHash);
  }, [permitidas]);

  const usuarios = datos.usuarios.filter((u) => u.rol === "MUNICIPAL");
  const supervisores = datos.usuarios.filter((u) => u.rol === "EMPRESA");
  const areasDeUsuario = (usuario: (typeof usuarios)[number]) =>
    usuario.areas?.length
      ? usuario.areas
      : usuario.area
        ? [usuario.area]
        : [];
  const pendientesArea = usuarios.filter(
    (usuario) =>
      usuario.cargo !== "ADMINISTRADOR" &&
      usuario.cargo !== "DIRECTOR" &&
      !areasDeUsuario(usuario).some((area) => area.activa),
  );
  const areasConAsignadas = new Map(
    datos.areas.map((area) => [area.id, area]),
  );
  for (const usuario of usuarios) {
    for (const area of areasDeUsuario(usuario)) {
      if (!areasConAsignadas.has(area.id)) {
        areasConAsignadas.set(area.id, area);
      }
    }
  }
  for (const destinatario of datos.destinatarios) {
    if (destinatario.area && !areasConAsignadas.has(destinatario.area.id)) {
      areasConAsignadas.set(destinatario.area.id, destinatario.area);
    }
  }
  const opcionesAreas = Array.from(areasConAsignadas.values()).map((area) => ({
    valor: String(area.id),
    label: `${area.nombre}${area.activa ? "" : " (inactiva)"}`,
    deshabilitada: !area.activa,
  }));

  const opcionesEmpresas = datos.empresas
    .filter((empresa) => empresa.activo)
    .map((empresa) => ({
      valor: empresa.rut,
      label: `${empresa.rut} · ${empresa.nombre}`,
    }));

  const opcionesAlcance = [
    ...Array.from(areasConAsignadas.values()).map((area) => ({
      valor: `area:${area.id}`,
      label: `${area.nombre}${area.activa ? "" : " (inactiva)"}`,
      grupo: "Áreas",
      deshabilitada: !area.activa,
    })),
    ...datos.empresas.map((empresa) => ({
      valor: `empresa:${empresa.rut}`,
      label: `${empresa.nombre} · ${empresa.rut}${
        empresa.activo ? "" : " (inactiva)"
      }`,
      grupo: "Empresas",
      deshabilitada: !empresa.activo,
    })),
  ];

  const plazoMayor = Math.max(
    1,
    ...datos.prioridades.map((prioridad) => prioridad.dias_habiles),
  );

  const camposUsuario: CampoFormulario[] = [
    {
      nombre: "nombre",
      label: "Nombre",
      requerido: true,
      maxLength: MAX_NOMBRE,
    },
    {
      nombre: "correo",
      label: "Correo",
      tipo: "email",
      requerido: true,
      maxLength: MAX_CORREO,
    },
    {
      nombre: "rut",
      label: "RUT",
      tipo: "rut",
      requerido: true,
      nuloSiVacio: true,
      maxLength: MAX_RUT,
    },
    {
      nombre: "cargo",
      label: "Cargo",
      tipo: "select",
      requerido: true,
      opciones: CARGOS_MUNICIPALES,
      // No se puede cambiar el cargo propio; ocultarlo evita confusión.
      visibleSi: (_valores, fila) =>
        !fila || String(fila.id) !== String(usuarioId),
    },
    {
      nombre: "areas_ids",
      label: "Áreas municipales",
      tipo: "areas",
      visibleSi: (valores) => valores.cargo === "INSPECTOR",
      requerido: true,
      opciones: opcionesAreas,
      extraer: (fila) => {
        const areas = (fila.areas as AreaAdmin[] | undefined) ?? [];
        if (areas.length > 0) return areas.map((area) => String(area.id));
        return fila.area ? [String((fila.area as AreaAdmin).id)] : [];
      },
      ayuda:
        "Puedes asignar una o más áreas. Obligatoria para usuarios municipales; opcional para administradores.",
    },
    {
      nombre: "password",
      label: "Contraseña inicial",
      tipo: "password",
      soloCreacion: true,
      maxLength: MAX_PASSWORD,
      ayuda: "Entre 8 y 128 caracteres",
    },
    {
      nombre: "puede_reabrir",
      label: "Puede reabrir tickets cerrados",
      tipo: "checkbox",
      visibleSi: (valores) => valores.cargo === "INSPECTOR",
    },
    {
      nombre: "puede_modificar_contratos",
      label: "Puede administrar contratos y órdenes de compra",
      tipo: "checkbox",
      visibleSi: (valores) => valores.cargo === "INSPECTOR",
    },
    { nombre: "is_active", label: "Activo", tipo: "checkbox" },
  ];

  const camposSupervisor: CampoFormulario[] = [
    {
      nombre: "nombre",
      label: "Nombre",
      requerido: true,
      maxLength: MAX_NOMBRE,
    },
    {
      nombre: "correo",
      label: "Correo",
      tipo: "email",
      requerido: true,
      maxLength: MAX_CORREO,
    },
    {
      nombre: "rut",
      label: "RUT",
      tipo: "rut",
      requerido: true,
      nuloSiVacio: true,
      maxLength: MAX_RUT,
    },
    {
      nombre: "empresa_rut",
      label: "Empresa",
      tipo: "select",
      requerido: true,
      opciones: opcionesEmpresas,
      extraer: (fila) => (fila.empresa as EmpresaAdmin | null)?.rut ?? "",
    },
    { nombre: "is_active", label: "Activo", tipo: "checkbox" },
  ];

  return (
    <div className="grid gap-4 2xl:grid-cols-[220px_minmax(0,1fr)] 2xl:items-start 2xl:gap-8">
      <div className="2xl:hidden">
        <Campo label="Sección" nombre="seccion-admin">
          <Selector
            id="seccion-admin"
            name="seccion-admin"
            value={activa}
            onChange={(evento) => {
              const id = evento.target.value;
              if (!esIdSeccion(id)) return;
              setActiva(id);
              window.location.hash = id;
            }}
          >
            {grupos.map((grupo) => (
              <optgroup key={grupo.titulo} label={grupo.titulo}>
                {grupo.secciones.map((seccion) => (
                  <option key={seccion.id} value={seccion.id}>
                    {seccion.label}
                  </option>
                ))}
              </optgroup>
            ))}
          </Selector>
        </Campo>
      </div>

      <nav
        aria-label="Secciones de administración"
        className="hidden 2xl:sticky 2xl:top-20 2xl:block 2xl:max-h-[calc(100dvh-6rem)] 2xl:overflow-y-auto 2xl:pb-6"
      >
        {grupos.map((grupo, indice) => {
          const Icono = grupo.icono;
          const grupoActivo = grupo.secciones.some(
            (seccion) => seccion.id === activa,
          );
          return (
            <div key={grupo.titulo} className={indice > 0 ? "mt-5" : ""}>
              <p
                className={`mb-0.5 flex items-center gap-2 px-2 py-1 text-xs font-semibold uppercase tracking-[0.08em] ${
                  grupoActivo ? "text-verde-700" : "text-ink-400"
                }`}
              >
                <Icono
                  className={`h-4 w-4 shrink-0 ${
                    grupoActivo ? "text-verde-700" : "text-ink-300"
                  }`}
                />
                {grupo.titulo}
              </p>
              <ul className="space-y-0.5">
                {grupo.secciones.map((seccion) => {
                  const activaSeccion = activa === seccion.id;
                  return (
                    <li key={seccion.id}>
                      <a
                        href={`#${seccion.id}`}
                        onClick={() => setActiva(seccion.id)}
                        aria-current={activaSeccion ? "location" : undefined}
                        className={`flex items-center rounded-md px-2 py-2 text-sm transition-colors ${
                          activaSeccion
                            ? "bg-verde-50 font-semibold text-verde-800"
                            : "font-medium text-ink-500 hover:bg-ink-50 hover:text-ink-800"
                        }`}
                      >
                        <span className="truncate">{seccion.label}</span>
                      </a>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </nav>

      <div className="min-w-0 space-y-6">
        {activa === "usuarios" && pendientesArea.length > 0 ? (
          <p
            role="status"
            className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"
          >
            Hay {pendientesArea.length}{" "}
            {pendientesArea.length === 1
              ? "usuario municipal pendiente"
              : "usuarios municipales pendientes"}{" "}
            de asignación a un área activa. Edita sus datos en Usuarios internos
            para completar la asignación.
          </p>
        ) : null}
        <SeccionCatalogo
          id="usuarios"
          titulo="Usuarios internos"
          descripcion="Personal municipal con acceso al sistema, según su cargo y área."
          etiquetaNuevo="Nuevo usuario"
          recurso="/api/admin/usuarios"
          oculto={activa !== "usuarios"}
          eliminable
          filas={usuarios}
          idDe={(fila) => fila.id as number}
          anchos={["19.2%", "10.9%", "15.9%", "16.4%", "19.1%", "5.5rem"]}
          fijos={{ rol: "MUNICIPAL" }}
          iniciales={{
            nombre: "",
            correo: "",
            rut: "",
            cargo: "INSPECTOR",
            areas_ids: [],
            password: "",
            puede_reabrir: false,
            puede_modificar_contratos: false,
            is_active: true,
          }}
          columnas={[
            nombreFila("nombre"),
            { label: "RUT", ...texto("rut") },
            {
              label: "Áreas",
              completa: true,
              valor: (fila) => {
                const areas = [
                  ...((fila.areas as AreaAdmin[] | undefined) ?? []),
                ];
                const heredada = fila.area as AreaAdmin | null;
                if (heredada && !areas.some((area) => area.id === heredada.id)) {
                  areas.push(heredada);
                }
                const texto =
                  areas.length > 0
                    ? areas
                        .map(
                          (area) =>
                            `${area.nombre}${area.activa ? "" : " (inactiva)"}`,
                        )
                        .join(", ")
                    : fila.cargo === "DIRECTOR" || fila.cargo === "ADMINISTRADOR"
                      ? "No aplica"
                      : "Sin áreas asignadas";
                return (
                  <span className="block truncate text-sm text-ink-600" title={texto}>
                    {texto}
                  </span>
                );
              },
            },
            {
              label: "Cargo",
              valor: (fila) => {
                const cargo = etiquetaCargo(String(fila.cargo));
                return (
                  <span
                    className="block truncate text-sm text-ink-600"
                    title={cargo}
                  >
                    {cargo}
                  </span>
                );
              },
            },
            { label: "Correo", completa: true, ...texto("correo", "max-w-56") },
            estado("is_active"),
          ]}
          campos={camposUsuario}
        />

        <SeccionCatalogo
          id="supervisores"
          titulo="Supervisores de empresa"
          descripcion="Usuarios de empresas externas que gestionan tickets y contratos."
          etiquetaNuevo="Nuevo supervisor"
          recurso="/api/admin/usuarios"
          oculto={activa !== "supervisores"}
          eliminable
          filas={supervisores}
          idDe={(fila) => fila.id as number}
          anchos={["24%", "11%", "22%", "23%", "10%"]}
          fijos={{ rol: "EMPRESA", cargo: "" }}
          mensajeCreado="El supervisor recibirá un correo para crear su contraseña."
          accionExtra={(fila) =>
            fila.invitacion_pendiente && fila.is_active ? (
              <ReenviarInvitacion
                id={Number(fila.id)}
                nombre={String(fila.nombre)}
              />
            ) : null
          }
          iniciales={{
            nombre: "",
            correo: "",
            rut: "",
            empresa_rut: "",
            is_active: true,
          }}
          columnas={[
            nombreFila("nombre"),
            { label: "RUT", ...texto("rut") },
            {
              label: "Empresa",
              completa: true,
              valor: (fila) => {
                const nombre = (fila.empresa as EmpresaAdmin | null)?.nombre ?? "";
                return (
                  <span
                    className="block max-w-48 truncate text-sm text-ink-600"
                    title={nombre}
                  >
                    {nombre || "—"}
                  </span>
                );
              },
            },
            { label: "Correo", completa: true, ...texto("correo", "max-w-48") },
            estadoSupervisor,
          ]}
          campos={camposSupervisor}
        />

        <SeccionCatalogo
          id="empresas"
          titulo="Empresas"
          descripcion="Empresas contratistas registradas en la plataforma."
          etiquetaNuevo="Nueva empresa"
          recurso="/api/admin/empresas"
          oculto={activa !== "empresas"}
          eliminable
          filas={datos.empresas}
          idDe={(fila) => fila.rut as string}
          anchos={["36%", "12%", "30%", "10%"]}
          iniciales={{
            rut: "",
            nombre: "",
            direccion_comercial: "",
            direccion_base: "",
            contacto_administrador_nombre: "",
            contacto_administrador_correo: "",
            contacto_administrador_telefono: "",
            contacto_supervisor_nombre: "",
            contacto_supervisor_correo: "",
            contacto_supervisor_telefono: "",
            activo: true,
          }}
          columnas={[
            nombreFila("nombre"),
            { label: "RUT", ...texto("rut") },
            {
              label: "Administrador de contrato",
              completa: true,
              ...texto("contacto_administrador_nombre", "max-w-48"),
            },
            estado("activo"),
          ]}
          campos={[
            {
              nombre: "rut",
              label: "RUT",
              tipo: "rut",
              requerido: true,
              maxLength: MAX_RUT,
            },
            {
              nombre: "nombre",
              label: "Razón social",
              requerido: true,
              maxLength: MAX_NOMBRE_EMPRESA,
            },
            {
              nombre: "direccion_comercial",
              label: "Dirección comercial",
              maxLength: MAX_DIRECCION,
            },
            {
              nombre: "direccion_base",
              label: "Dirección base Nacimiento",
              maxLength: MAX_DIRECCION,
            },
            {
              nombre: "contacto_administrador_nombre",
              label: "Administrador de contrato / jefe zonal",
              maxLength: MAX_NOMBRE,
            },
            {
              nombre: "contacto_administrador_correo",
              label: "Correo del administrador / jefe zonal",
              tipo: "email",
              maxLength: MAX_CORREO,
            },
            {
              nombre: "contacto_administrador_telefono",
              label: "Teléfono del administrador / jefe zonal",
              maxLength: MAX_TELEFONO,
            },
            {
              nombre: "contacto_supervisor_nombre",
              label: "Supervisor (contraparte local)",
              maxLength: MAX_NOMBRE,
            },
            {
              nombre: "contacto_supervisor_correo",
              label: "Correo del supervisor (contraparte local)",
              tipo: "email",
              maxLength: MAX_CORREO,
            },
            {
              nombre: "contacto_supervisor_telefono",
              label: "Teléfono del supervisor (contraparte local)",
              maxLength: MAX_TELEFONO,
            },
            { nombre: "activo", label: "Activa", tipo: "checkbox" },
          ]}
        />

        <SeccionCatalogo
          id="areas"
          titulo="Áreas"
          descripcion="Unidades municipales que reciben y gestionan tickets."
          etiquetaNuevo="Nueva área"
          recurso="/api/admin/areas"
          oculto={activa !== "areas"}
          eliminable
          filas={datos.areas}
          idDe={(fila) => fila.id as number}
          anchos={["80%", "10%"]}
          iniciales={{ nombre: "", activa: true }}
          columnas={[nombreFila("nombre"), estado("activa")]}
          campos={[
            {
              nombre: "nombre",
              label: "Nombre",
              requerido: true,
              maxLength: MAX_NOMBRE,
            },
            { nombre: "activa", label: "Activa", tipo: "checkbox" },
          ]}
        />

        <SeccionCatalogo
          id="prioridades"
          titulo="Prioridades y plazos"
          descripcion="Niveles de prioridad y días hábiles para resolver cada ticket."
          etiquetaNuevo="Nueva prioridad"
          recurso="/api/admin/prioridades"
          oculto={activa !== "prioridades"}
          eliminable
          filas={datos.prioridades}
          idDe={(fila) => fila.id as number}
          anchos={["48%", "20%", "12%", "10%"]}
          iniciales={{ nombre: "", dias_habiles: 5, activa: true }}
          columnas={[
            nombreFila("nombre"),
            { label: "Código", ...texto("codigo") },
            {
              label: "Días hábiles",
              valor: (fila) => (
                <span className="text-sm tabular-nums text-ink-600">
                  {String(fila.dias_habiles)}
                </span>
              ),
            },
            estado("activa"),
          ]}
          campos={[
            {
              nombre: "nombre",
              label: "Nombre",
              requerido: true,
              maxLength: MAX_PRIORIDAD,
            },
            {
              nombre: "dias_habiles",
              label: "Días hábiles de plazo",
              tipo: "number",
              requerido: true,
              min: 1,
            },
            { nombre: "activa", label: "Activa", tipo: "checkbox" },
          ]}
        />

        <SeccionCatalogo
          id="destinatarios"
          titulo="Destinatarios de notificaciones"
          descripcion="Correos que reciben avisos de tickets según el área o empresa seleccionada."
          etiquetaNuevo="Nuevo destinatario"
          recurso="/api/admin/destinatarios"
          oculto={activa !== "destinatarios"}
          eliminable
          filas={datos.destinatarios}
          idDe={(fila) => fila.id as number}
          anchos={["25%", "30%", "30%", "10%"]}
          iniciales={{ nombre: "", correo: "", alcance: "", activo: true }}
          columnas={[
            nombreFila("nombre"),
            { label: "Correo", completa: true, ...texto("correo", "max-w-56") },
            {
              label: "Alcance",
              valor: (fila) => {
                const area = fila.area as AreaAdmin | null | undefined;
                const empresa = fila.empresa as
                  | { nombre: string; rut: string }
                  | null
                  | undefined;
                return (
                  <span className="text-sm text-ink-600">
                    {area
                      ? `Área: ${area.nombre}`
                      : empresa
                        ? `Empresa: ${empresa.nombre}`
                        : "—"}
                  </span>
                );
              },
            },
            estado("activo"),
          ]}
          campos={[
            {
              nombre: "nombre",
              label: "Nombre",
              requerido: true,
              maxLength: MAX_NOMBRE,
            },
            {
              nombre: "correo",
              label: "Correo electrónico",
              tipo: "email",
              requerido: true,
              maxLength: MAX_CORREO_DESTINATARIO,
            },
            {
              nombre: "alcance",
              label: "Área o empresa",
              tipo: "select",
              requerido: true,
              opciones: opcionesAlcance,
              ayuda: "Recibe avisos solo de los tickets del área o empresa seleccionada.",
              extraer: (fila) => {
                const area = fila.area as AreaAdmin | null | undefined;
                const empresa = fila.empresa as { rut: string } | null | undefined;
                return area
                  ? `area:${area.id}`
                  : empresa
                    ? `empresa:${empresa.rut}`
                    : "";
              },
              alEnviar: (valor) => {
                const [tipo, referencia] = String(valor ?? "").split(":");
                return tipo === "area"
                  ? { area_id: Number(referencia), empresa_rut: null }
                  : { area_id: null, empresa_rut: referencia ?? null };
              },
            },
            { nombre: "activo", label: "Activo", tipo: "checkbox" },
          ]}
        />

        {esDirector ? null : (
          <section
            id="parametros"
            hidden={activa !== "parametros"}
            className="scroll-mt-20"
          >
            <h2 className="text-sm font-bold tracking-tight text-ink-900">
              Parámetros generales
            </h2>
            <p className="mb-3 mt-0.5 max-w-2xl text-sm text-ink-500">
              Configuración global de códigos, fechas y avisos de contratos y tickets.
            </p>
            <InterruptorFechaHora />
            <ConfiguracionEdicionTicket />
            <ConfiguracionPostergacion maximoPrioridad={plazoMayor} />
            <ConfiguracionCodigoContrato />
            <ConfiguracionAvisosContrato />
            <ConfiguracionAvisosTicket />
            <p className="text-sm text-ink-500">
              Los plazos se configuran por prioridad. La postergación de una
              subsanación tiene un tope global definido arriba. El envío de correo
              se configurará junto con las notificaciones.
            </p>
          </section>
        )}
      </div>
    </div>
  );
}

type IdSeccion =
  | "usuarios"
  | "supervisores"
  | "empresas"
  | "areas"
  | "prioridades"
  | "destinatarios"
  | "parametros";

const SECCIONES_DIRECTOR: IdSeccion[] = [
  "supervisores",
  "empresas",
  "areas",
];

const GRUPOS: {
  titulo: string;
  icono: (props: { className?: string }) => ReactNode;
  secciones: { id: IdSeccion; label: string }[];
}[] = [
  {
    titulo: "Gestión de usuarios",
    icono: IconoUsuarios,
    secciones: [
      { id: "usuarios", label: "Usuarios internos" },
      { id: "supervisores", label: "Supervisores" },
    ],
  },
  {
    titulo: "Organización",
    icono: IconoEdificio,
    secciones: [
      { id: "empresas", label: "Empresas" },
      { id: "areas", label: "Áreas" },
    ],
  },
  {
    titulo: "Catálogos",
    icono: IconoPortapapeles,
    secciones: [
      { id: "prioridades", label: "Prioridades y plazos" },
      { id: "destinatarios", label: "Destinatarios" },
    ],
  },
  {
    titulo: "Configuración",
    icono: IconoAjustes,
    secciones: [{ id: "parametros", label: "Parámetros generales" }],
  },
];

function esIdSeccion(valor: string): valor is IdSeccion {
  return GRUPOS.some((grupo) =>
    grupo.secciones.some((seccion) => seccion.id === valor),
  );
}

function etiquetaCargo(cargo: string): string {
  return (
    CARGOS_MUNICIPALES.find((opcion) => opcion.valor === cargo)?.label ?? cargo
  );
}
