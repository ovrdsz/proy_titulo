"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { ConfirmarEliminacion } from "@/components/admin/confirmar-eliminacion";
import { InterruptorFechaHora } from "@/components/admin/interruptor-fecha-hora";
import { ModalResultado } from "@/components/admin/modal-resultado";
import { IconoBasura, IconoCerrar, IconoLapiz, IconoMas } from "@/components/iconos";
import { Boton } from "@/components/ui/boton";
import { Campo, CampoTexto, Selector } from "@/components/ui/campo";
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
  type FeriadoAdmin,
} from "@/lib/admin";
import { mapearErroresBackend } from "@/lib/contratos";
import { mensajeParaEstado } from "@/lib/errores-envio";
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
  | "rut";

interface CampoFormulario {
  nombre: string;
  label: string;
  tipo?: TipoCampo;
  requerido?: boolean;
  requeridoSi?: (valores: Fila) => boolean;
  soloCreacion?: boolean;
  soloAlta?: boolean;
  opciones?: { valor: string; label: string; deshabilitada?: boolean }[];
  ayuda?: string;
  nuloSiVacio?: boolean;
  extraer?: (fila: Fila) => unknown;
}

interface Columna {
  label: string;
  valor: (fila: Fila) => ReactNode;
  className?: string;
}

interface SeccionProps {
  id: string;
  titulo: string;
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
      <col style={{ width: "6rem" }} />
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

function InterruptorFeriado({ feriado }: { feriado: FeriadoAdmin }) {
  const router = useRouter();
  const [activo, setActivo] = useState(feriado.activo);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState(false);
  const bloqueado = feriado.irrenunciable;

  async function alternar() {
    if (bloqueado || guardando) return;

    const siguiente = !activo;
    setActivo(siguiente);
    setGuardando(true);
    setError(false);
    try {
      const respuesta = await fetch(`/api/admin/feriados/${feriado.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ activo: siguiente }),
      });
      if (!respuesta.ok) throw new Error("no guardado");
      router.refresh();
    } catch {
      setActivo(!siguiente);
      setError(true);
    } finally {
      setGuardando(false);
    }
  }

  return (
    <span className="flex items-center gap-2">
      <button
        type="button"
        role="switch"
        aria-checked={activo}
        aria-label={`Activo ${feriado.fecha}`}
        title={
          bloqueado
            ? "Los feriados irrenunciables no se pueden desactivar"
            : undefined
        }
        disabled={bloqueado || guardando}
        onClick={alternar}
        className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-verde-600 focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed ${
          activo
            ? "border-verde-700/10 bg-verde-600"
            : "border-ink-200 bg-ink-200"
        } ${bloqueado ? "opacity-60" : "cursor-pointer"}`}
      >
        <span
          className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-sm transition-transform ${
            activo ? "translate-x-4" : "translate-x-0.5"
          }`}
        />
      </button>
      {error ? (
        <span className="text-[10px] font-medium text-red-600">Error</span>
      ) : null}
    </span>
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
): Fila {
  const cuerpo: Fila = { ...fijos };
  for (const campo of campos) {
    if (campo.soloAlta && !esCreacion) continue;
    const bruto = valores[campo.nombre];
    if (campo.soloCreacion && !esCreacion) {
      if (String(bruto ?? "").trim() === "") continue;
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
        if (campo.requeridoSi && !campo.requeridoSi({ ...valores, [nombre]: valor })) {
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
      const valor = String(valores[campo.nombre] ?? "").trim();
      if (
        (campo.requerido ||
          campo.requeridoSi?.(valores) ||
          (campo.soloCreacion && esCreacion)) &&
        valor === ""
      ) {
        erroresCampo[campo.nombre] =
          campo.soloCreacion && esCreacion
            ? "Define una contraseña inicial."
            : "Este campo es obligatorio.";
      } else if (campo.tipo === "rut" && valor !== "" && !validarRut(valor)) {
        erroresCampo[campo.nombre] = "RUT inválido.";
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
          construirCuerpo(campos, valores, esCreacion, fijos),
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
        {columnas.map((columna, indice) => (
          <TablaCelda
            key={columna.label}
            className={columna.className}
            // La primera columna es el título de la ficha en móvil.
            dataLabel={indice === 0 ? undefined : columna.label}
          >
            {columna.valor(fila)}
          </TablaCelda>
        ))}
        <TablaCelda>
          <div className="flex items-center justify-end gap-1">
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
    <section id={id} className="scroll-mt-20">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-semibold tracking-tight text-ink-900">
            {titulo}
          </h2>
          <Chip className="border-ink-200 bg-ink-50 text-ink-500">
            {filas.length}
          </Chip>
        </div>
        <Boton
          type="button"
          variant="secondary"
          size="sm"
          onClick={abrirNuevo}
          icon={<IconoMas className="h-3.5 w-3.5" />}
        >
          {etiquetaNuevo}
        </Boton>
      </div>

      <Tarjeta className="overflow-hidden tabla-admin">
        {lista.length === 0 ? (
          <p className="px-4 py-8 text-center text-[13px] text-ink-400">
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
                  <TablaEncabezado className="w-16" />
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
              ? "El registro se creó correctamente."
              : "Los cambios se guardaron correctamente."
          }
          autoCerrar={2_200}
          onCerrar={() => setGuardado(null)}
        />
      ) : null}

      {abierta ? (
        <div
          className={`form-admin mt-3 ${
            saliendo ? "form-admin-salida" : "form-admin-entrada"
          }`}
          onAnimationEnd={(evento) => {
            if (saliendo && evento.target === evento.currentTarget) {
              finalizarCierre();
            }
          }}
        >
          <Tarjeta className="min-h-0 overflow-hidden p-4">
            <div className="mb-3 flex items-start justify-between gap-3">
              <p className="text-[13px] font-semibold text-ink-900">
                {esCreacion ? etiquetaNuevo : `Editar ${titulo.toLowerCase()}`}
              </p>
              <button
                type="button"
                aria-label="Cerrar formulario"
                onClick={cerrar}
                className="flex h-8 w-8 items-center justify-center rounded-md text-ink-400 transition-colors hover:bg-ink-100 hover:text-ink-700"
              >
                <IconoCerrar className="h-3.5 w-3.5" />
              </button>
            </div>
            {errorGeneral ? (
              <p
                role="alert"
                className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[12px] font-medium text-red-700"
              >
                {errorGeneral}
              </p>
            ) : null}
            <form onSubmit={enviar}>
              <div className="grid gap-3 sm:grid-cols-2">
                {campos
                  .filter((campo) => !campo.soloAlta || esCreacion)
                  .map((campo) => (
                  <Campo
                    key={campo.nombre}
                    label={campo.label}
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
                        {(campo.opciones ?? []).map((opcion) => (
                          <option
                            key={opcion.valor}
                            value={opcion.valor}
                            disabled={opcion.deshabilitada}
                          >
                            {opcion.label}
                          </option>
                        ))}
                      </Selector>
                    ) : campo.tipo === "checkbox" ? (
                      <span className="flex h-9 items-center">
                        <input
                          type="checkbox"
                          className="h-4 w-4 rounded border-ink-300"
                          checked={Boolean(valores[campo.nombre])}
                          onChange={(evento) =>
                            actualizar(campo.nombre, evento.target.checked)
                          }
                        />
                      </span>
                    ) : (
                      <CampoTexto
                        type={
                          campo.tipo === "rut" ? "text" : (campo.tipo ?? "text")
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
                ))}
              </div>
              <div className="mt-4 flex justify-end gap-2">
                <Boton type="button" variant="ghost" size="sm" onClick={cerrar}>
                  Cancelar
                </Boton>
                <Boton type="submit" size="sm" disabled={enviando}>
                  {enviando ? "Guardando…" : "Guardar"}
                </Boton>
              </div>
            </form>
          </Tarjeta>
        </div>
      ) : null}
    </section>
  );
}

const estado = (clave: string): Columna => ({
  label: "Estado",
  valor: (fila) => <EstadoChip activo={fila[clave] === true} />,
});

const texto = (clave: string, max = "") => ({
  valor: (fila: Fila) => {
    const valor = String(fila[clave] ?? "");
    return (
      <span
        className={`text-[13px] text-ink-600 ${max ? `block ${max} truncate` : ""}`}
        title={max ? valor : undefined}
      >
        {valor || "—"}
      </span>
    );
  },
});

const nombreFila = (clave: string): Columna => ({
  label: "Nombre",
  valor: (fila) => (
    <span className="text-[13px] font-medium text-ink-800">
      {String(fila[clave] ?? "")}
    </span>
  ),
});

export function PanelAdmin({
  datos,
  hoy,
}: {
  datos: DatosAdmin;
  hoy: string;
}) {
  const usuarios = datos.usuarios.filter((u) => u.rol === "MUNICIPAL");
  const supervisores = datos.usuarios.filter((u) => u.rol === "EMPRESA");
  const pendientesArea = usuarios.filter(
    (usuario) => usuario.cargo !== "ADMINISTRADOR" && !usuario.area?.activa,
  );
  const areasConAsignadas = new Map(
    datos.areas.map((area) => [area.id, area]),
  );
  for (const usuario of usuarios) {
    if (usuario.area && !areasConAsignadas.has(usuario.area.id)) {
      areasConAsignadas.set(usuario.area.id, usuario.area);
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

  const camposUsuario: CampoFormulario[] = [
    { nombre: "nombre", label: "Nombre", requerido: true },
    { nombre: "correo", label: "Correo", tipo: "email", requerido: true },
    { nombre: "rut", label: "RUT", tipo: "rut", nuloSiVacio: true },
    {
      nombre: "cargo",
      label: "Cargo",
      tipo: "select",
      requerido: true,
      opciones: CARGOS_MUNICIPALES,
    },
    {
      nombre: "area_id",
      label: "Área municipal",
      tipo: "select",
      requeridoSi: (valores) => valores.cargo !== "ADMINISTRADOR",
      opciones: opcionesAreas,
      nuloSiVacio: true,
      ayuda: "Obligatoria para directores y usuarios municipales; opcional para administradores.",
    },
    {
      nombre: "password",
      label: "Contraseña inicial",
      tipo: "password",
      soloCreacion: true,
      ayuda: "Mínimo 8 caracteres",
    },
    { nombre: "is_active", label: "Activo", tipo: "checkbox" },
  ];

  const camposSupervisor: CampoFormulario[] = [
    { nombre: "nombre", label: "Nombre", requerido: true },
    { nombre: "correo", label: "Correo", tipo: "email", requerido: true },
    { nombre: "rut", label: "RUT", tipo: "rut", requerido: true, nuloSiVacio: true },
    {
      nombre: "empresa_rut",
      label: "Empresa",
      tipo: "select",
      requerido: true,
      opciones: opcionesEmpresas,
      extraer: (fila) => (fila.empresa as EmpresaAdmin | null)?.rut ?? "",
    },
    {
      nombre: "password",
      label: "Contraseña inicial",
      tipo: "password",
      soloCreacion: true,
      ayuda: "Mínimo 8 caracteres",
    },
    { nombre: "is_active", label: "Activo", tipo: "checkbox" },
  ];

  return (
    <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
      <Tarjeta className="h-fit p-2 lg:sticky lg:top-20 lg:max-h-[calc(100dvh-6rem)] lg:overflow-y-auto">
        <p className="hidden px-2 pb-2 pt-1 text-[10px] font-semibold uppercase tracking-[0.1em] text-ink-400 lg:block">
          Configuración
        </p>
        <ul className="flex gap-1 overflow-x-auto pb-1 lg:block lg:space-y-1 lg:overflow-visible lg:pb-0">
          {ENLACES.map((enlace) => (
            <li key={enlace.id} className="shrink-0 lg:shrink">
              <a
                href={`#${enlace.id}`}
                className="flex whitespace-nowrap rounded-lg px-3 py-2 text-[13px] font-medium text-ink-500 transition-colors hover:bg-ink-100/60 hover:text-ink-800"
              >
                {enlace.label}
              </a>
            </li>
          ))}
        </ul>
      </Tarjeta>

      <div className="min-w-0 space-y-6">
        {pendientesArea.length > 0 ? (
          <p
            role="status"
            className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-[13px] text-amber-900"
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
          etiquetaNuevo="Nuevo usuario"
          recurso="/api/admin/usuarios"
          eliminable
          filas={usuarios}
          idDe={(fila) => fila.id as number}
          fijos={{ rol: "MUNICIPAL" }}
          iniciales={{
            nombre: "",
            correo: "",
            rut: "",
            cargo: "INSPECTOR",
            area_id: "",
            password: "",
            is_active: true,
          }}
          columnas={[
            nombreFila("nombre"),
            { label: "RUT", ...texto("rut") },
            {
              label: "Área municipal",
              valor: (fila) => {
                const area = fila.area as AreaAdmin | null;
                return (
                  <span className="text-[13px] text-ink-600">
                    {area
                      ? `${area.nombre}${area.activa ? "" : " (inactiva)"}`
                      : "Sin área asignada"}
                  </span>
                );
              },
            },
            {
              label: "Cargo",
              valor: (fila) => (
                <span className="text-[13px] text-ink-600">
                  {etiquetaCargo(String(fila.cargo))}
                </span>
              ),
            },
            { label: "Correo", ...texto("correo", "max-w-56") },
            estado("is_active"),
          ]}
          campos={camposUsuario}
        />

        <SeccionCatalogo
          id="supervisores"
          titulo="Supervisores de empresa"
          etiquetaNuevo="Nuevo supervisor"
          recurso="/api/admin/usuarios"
          eliminable
          filas={supervisores}
          idDe={(fila) => fila.id as number}
          fijos={{ rol: "EMPRESA", cargo: "" }}
          iniciales={{
            nombre: "",
            correo: "",
            rut: "",
            empresa_rut: "",
            password: "",
            is_active: true,
          }}
          columnas={[
            nombreFila("nombre"),
            { label: "RUT", ...texto("rut") },
            {
              label: "Empresa",
              valor: (fila) => {
                const nombre = (fila.empresa as EmpresaAdmin | null)?.nombre ?? "";
                return (
                  <span
                    className="block max-w-48 truncate text-[13px] text-ink-600"
                    title={nombre}
                  >
                    {nombre || "—"}
                  </span>
                );
              },
            },
            { label: "Correo", ...texto("correo", "max-w-48") },
            estado("is_active"),
          ]}
          campos={camposSupervisor}
        />

        <SeccionCatalogo
          id="empresas"
          titulo="Empresas"
          etiquetaNuevo="Nueva empresa"
          recurso="/api/admin/empresas"
          eliminable
          filas={datos.empresas}
          idDe={(fila) => fila.rut as string}
          iniciales={{ rut: "", nombre: "", activo: true }}
          columnas={[
            { label: "RUT", ...texto("rut") },
            nombreFila("nombre"),
            estado("activo"),
          ]}
          campos={[
            { nombre: "rut", label: "RUT", tipo: "rut", requerido: true },
            { nombre: "nombre", label: "Nombre", requerido: true },
            { nombre: "activo", label: "Activa", tipo: "checkbox" },
          ]}
        />

        <SeccionCatalogo
          id="areas"
          titulo="Áreas"
          etiquetaNuevo="Nueva área"
          recurso="/api/admin/areas"
          eliminable
          filas={datos.areas}
          idDe={(fila) => fila.id as number}
          iniciales={{ nombre: "", activa: true }}
          columnas={[nombreFila("nombre"), estado("activa")]}
          campos={[
            { nombre: "nombre", label: "Nombre", requerido: true },
            { nombre: "activa", label: "Activa", tipo: "checkbox" },
          ]}
        />

        <SeccionCatalogo
          id="prioridades"
          titulo="Prioridades y plazos"
          etiquetaNuevo="Nueva prioridad"
          recurso="/api/admin/prioridades"
          eliminable
          filas={datos.prioridades}
          idDe={(fila) => fila.id as number}
          iniciales={{ nombre: "", dias_habiles: 5, activa: true }}
          columnas={[
            nombreFila("nombre"),
            { label: "Código", ...texto("codigo") },
            {
              label: "Días hábiles",
              valor: (fila) => (
                <span className="text-[13px] tabular-nums text-ink-600">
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
            },
            {
              nombre: "dias_habiles",
              label: "Días hábiles de plazo",
              tipo: "number",
              requerido: true,
            },
            { nombre: "activa", label: "Activa", tipo: "checkbox" },
          ]}
        />

        <SeccionCatalogo
          id="feriados"
          titulo="Feriados"
          etiquetaNuevo="Nuevo feriado"
          recurso="/api/admin/feriados"
          filas={ordenarFeriados(datos.feriados, hoy)}
          idDe={(fila) => fila.id as number}
          iniciales={{ fecha: "", nombre: "", irrenunciable: false }}
          limite={4}
          anchos={["7rem", "", "9.5rem", "4.5rem"]}
          eliminable
          columnas={[
            {
              label: "Fecha",
              valor: (fila) => (
                <span className="text-[13px] font-medium text-ink-800">
                  {formatearFecha(String(fila.fecha ?? ""))}
                </span>
              ),
            },
            {
              label: "Descripción",
              className: "whitespace-normal",
              ...texto("nombre"),
            },
            {
              label: "Tipo",
              valor: (fila) =>
                fila.irrenunciable === true ? (
                  <Chip className="border-ink-300 bg-ink-50 text-ink-700">
                    IRRENUNCIABLE
                  </Chip>
                ) : null,
            },
            {
              label: "Activo",
              valor: (fila) => (
                <InterruptorFeriado
                  feriado={fila as unknown as FeriadoAdmin}
                />
              ),
            },
          ]}
          campos={[
            { nombre: "fecha", label: "Fecha", tipo: "date", requerido: true },
            { nombre: "nombre", label: "Descripción" },
            {
              nombre: "irrenunciable",
              label: "Irrenunciable",
              tipo: "checkbox",
              soloAlta: true,
              ayuda: "Solo se define al crear el feriado.",
            },
          ]}
        />

        <SeccionCatalogo
          id="destinatarios"
          titulo="Destinatarios de notificaciones"
          etiquetaNuevo="Nuevo destinatario"
          recurso="/api/admin/destinatarios"
          eliminable
          filas={datos.destinatarios}
          idDe={(fila) => fila.id as number}
          iniciales={{ nombre: "", correo: "", activo: true }}
          columnas={[
            nombreFila("nombre"),
            { label: "Correo", ...texto("correo", "max-w-56") },
            estado("activo"),
          ]}
          campos={[
            { nombre: "nombre", label: "Nombre" },
            {
              nombre: "correo",
              label: "Correo electrónico",
              tipo: "email",
              requerido: true,
            },
            { nombre: "activo", label: "Activo", tipo: "checkbox" },
          ]}
        />

        <section id="parametros" className="scroll-mt-20">
          <h2 className="mb-3 text-sm font-semibold tracking-tight text-ink-900">
            Parámetros generales
          </h2>
          <InterruptorFechaHora />
          <p className="text-[12px] text-ink-500">
            Los plazos se configuran por prioridad y los feriados activos se
            descuentan del cálculo de días hábiles. Los irrenunciables se cargan
            automáticamente y no se pueden desactivar. El envío de correo se
            configurará junto con las notificaciones.
          </p>
        </section>
      </div>
    </div>
  );
}

const ENLACES = [
  { id: "usuarios", label: "Usuarios internos" },
  { id: "supervisores", label: "Supervisores" },
  { id: "empresas", label: "Empresas" },
  { id: "areas", label: "Áreas" },
  { id: "prioridades", label: "Prioridades y plazos" },
  { id: "feriados", label: "Feriados" },
  { id: "destinatarios", label: "Destinatarios" },
  { id: "parametros", label: "Parámetros generales" },
];

function ordenarFeriados(
  feriados: FeriadoAdmin[],
  hoy: string,
): FeriadoAdmin[] {
  const futuros = feriados
    .filter((feriado) => feriado.fecha >= hoy)
    .sort((a, b) => a.fecha.localeCompare(b.fecha));
  const pasados = feriados
    .filter((feriado) => feriado.fecha < hoy)
    .sort((a, b) => b.fecha.localeCompare(a.fecha));
  return [...futuros, ...pasados];
}

/** Fecha ISO del backend (`2026-12-25`) a `dd-mm-aaaa`. */
function formatearFecha(fecha: string): string {
  return fecha.split("-").reverse().join("-");
}

function etiquetaCargo(cargo: string): string {
  return (
    CARGOS_MUNICIPALES.find((opcion) => opcion.valor === cargo)?.label ?? cargo
  );
}
