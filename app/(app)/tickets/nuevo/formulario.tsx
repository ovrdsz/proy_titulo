"use client";

import { EquipoSupervisores } from "@/components/equipo-supervisores";

import Link from "next/link";
import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import {
  IconoCamara,
  IconoImagen,
  IconoMas,
  IconoUbicacion,
} from "@/components/iconos";
import { CuadriculaFotos } from "@/components/fotos-adjuntas";
import {
  BotonAdjuntarAntecedentes,
  ListaAdjuntosSeleccionados,
  useAdjuntos,
} from "@/components/adjuntos";
import { MapaReferencial } from "@/components/mapa-simulado";
import { SugerenciasDireccion } from "@/components/sugerencias-direccion";
import { Boton } from "@/components/ui/boton";
import {
  Campo,
  CampoTexto,
  CampoTextoArea,
} from "@/components/ui/campo";
import { Selector } from "@/components/ui/selector";
import { InsigniaExito } from "@/components/ui/insignia-exito";
import { Tarjeta, TarjetaBody, TarjetaHeader } from "@/components/ui/tarjeta";
import { contratosDeRut } from "@/lib/contratos";
import { MAX_ADJUNTOS } from "@/lib/adjuntos";
import {
  mensajeEstadoBorrador,
  useBorradorTicket,
  type ContenidoBorrador,
  type IdsSincronizados,
} from "@/lib/borradores-autoguardado";
import { hayCambiosEnDatos, hayContenidoBorrador } from "@/lib/borradores";
import type { Contrato } from "@/lib/datos/tipos";
import {
  MAX_DIRECCION,
  MAX_REFERENCIA,
  MAX_TEXTO_LARGO,
} from "@/lib/limites";
import {
  MAX_FOTOS,
  agregarFotos,
  calcularVencimiento,
  construirCuerpoTicket,
  formatearFechaHora,
  mapearErroresBackend,
  quitarFoto,
  validarNuevoTicket,
  type CampoNuevoTicket,
  type DatosNuevoTicket,
  type ErroresNuevoTicket,
  type FotoConArchivo,
} from "@/lib/nuevo-ticket";
import {
  mensajeAvisoFotos,
  procesarFotos,
} from "@/lib/fotos-adjuntas";
import {
  erroresDeArchivos,
  mensajeParaEstado,
  type ContextoEnvio,
  type ErroresArchivos,
} from "@/lib/errores-envio";
import {
  formatearCoordenadas,
  mensajeErrorUbicacion,
  obtenerUbicacion,
  parsearCoordenadas,
} from "@/lib/ubicacion";
import {
  buscarDirecciones,
  geocodificarInversa,
  type SugerenciaBusqueda,
} from "@/lib/geocodificacion";

interface EmpresaOpcion {
  rut: string;
  nombre: string;
}

interface SupervisorOpcion {
  id: number;
  nombre: string;
  rut: string | null;
  empresa_rut: string;
}

interface InspectorOpcion {
  id: number;
  nombre: string;
  areas: string[];
}

interface PrioridadOpcion {
  codigo: string;
  nombre: string;
  dias_habiles: number;
}

interface FormularioNuevoTicketProps {
  usuarioId?: number;
  creador: string;
  puedeModificarFecha?: boolean;
  contratos: Contrato[];
  empresas: EmpresaOpcion[];
  supervisores: SupervisorOpcion[];
  inspectores?: InspectorOpcion[];
  areas: string[];
  areaFija?: boolean;
  puedeAsignarResponsable?: boolean;
  prioridades: PrioridadOpcion[];
  borradorInicial?: string;
}

const readonlyCls =
  "border-ink-200/80 bg-ink-50 font-mono text-sm text-ink-600";

const botonBase =
  "inline-flex min-h-10 items-center justify-center gap-2 whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium transition-all duration-150 active:scale-[0.97] focus-within:ring-2 focus-within:ring-verde-600 focus-within:ring-offset-2 focus-within:ring-offset-background";

const botonGhost = `${botonBase} border border-transparent text-ink-600 hover:bg-ink-100/70 hover:text-ink-900`;

const botonPrimario = `${botonBase} cursor-pointer border border-verde-700/10 bg-verde-600 text-white shadow-sm hover:bg-verde-750`;

const botonSecundario = `${botonBase} cursor-pointer border border-ink-200 bg-surface text-ink-700 shadow-sm hover:bg-ink-50 hover:text-ink-900`;

const CONTEXTO_TICKET: ContextoEnvio = {
  registro: "el ticket",
  permiso: "crear tickets",
};

function ahoraLocal(): string {
  const ahora = new Date();
  const completar = (valor: number) => String(valor).padStart(2, "0");
  return `${ahora.getFullYear()}-${completar(ahora.getMonth() + 1)}-${completar(ahora.getDate())}T${completar(ahora.getHours())}:${completar(ahora.getMinutes())}`;
}

export function FormularioNuevoTicket({
  usuarioId = 0,
  creador,
  puedeModificarFecha = false,
  contratos,
  empresas,
  supervisores,
  inspectores = [],
  areas,
  areaFija = false,
  puedeAsignarResponsable = false,
  prioridades,
  borradorInicial,
}: FormularioNuevoTicketProps) {
  const [datos, setDatos] = useState<DatosNuevoTicket>({
    empresaRut: "",
    contrato: "",
    area: areaFija ? (areas[0] ?? "") : "",
    responsableId: "",
    prioridad: prioridades[0]?.codigo ?? "",
    fechaHora: "",
    descripcion: "",
    direccion: "",
    sector: "",
    referencia: "",
    coordenadas: "",
  });
  const [fotos, setFotos] = useState<FotoConArchivo[]>([]);
  const {
    adjuntos,
    aviso: avisoAdjuntos,
    errores: erroresAdjuntos,
    marcarErrores: marcarErroresAdjuntos,
    agregar: agregarAntecedentes,
    quitar: quitarAntecedente,
    reemplazar: reemplazarAdjuntos,
    marcarRemotos: marcarAdjuntosRemotos,
  } = useAdjuntos();
  const [errores, setErrores] = useState<ErroresNuevoTicket>({});
  const [avisoFotos, setAvisoFotos] = useState<string | null>(null);
  const [erroresFotos, setErroresFotos] = useState<ErroresArchivos>({
    porId: {},
  });
  const [procesandoFotos, setProcesandoFotos] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
  const [codigoCreado, setCodigoCreado] = useState<string | null>(null);
  const [obteniendoUbicacion, setObteniendoUbicacion] = useState(false);
  const [avisoUbicacion, setAvisoUbicacion] = useState<string | null>(null);
  const [conGeocodificacion, setConGeocodificacion] = useState(false);
  const [sugerenciasDireccion, setSugerenciasDireccion] = useState<
    SugerenciaBusqueda[]
  >([]);
  const [buscandoDireccion, setBuscandoDireccion] = useState(false);
  const [mostrarSugerencias, setMostrarSugerencias] = useState(false);
  const contadorFotos = useRef(0);
  const formularioRef = useRef<HTMLFormElement>(null);
  const contenedorDireccion = useRef<HTMLDivElement>(null);
  const solicitudGeocodificacion = useRef(0);
  const solicitudBusqueda = useRef(0);
  const temporizadorBusqueda = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );
  const [datosIniciales] = useState(datos);
  const hayCambios =
    fotos.length > 0 ||
    adjuntos.length > 0 ||
    hayCambiosEnDatos(datos, datosIniciales);

  function cargarBorrador(contenido: ContenidoBorrador) {
    setFotos((previas) => {
      for (const foto of previas) URL.revokeObjectURL(foto.url);
      return contenido.fotos;
    });
    reemplazarAdjuntos(contenido.adjuntos);
    const areaBorrador = areaFija ? (areas[0] ?? "") : contenido.datos.area;
    const responsableValido = inspectores.some(
      (inspector) =>
        String(inspector.id) === contenido.datos.responsableId &&
        inspector.areas.includes(areaBorrador),
    );
    setDatos({
      ...contenido.datos,
      sector: "",
      responsableId: responsableValido
        ? (contenido.datos.responsableId ?? "")
        : "",
      area: areaBorrador,
    });
    setErrores({});
    setErroresFotos({ porId: {} });
    setErrorGeneral(null);
    setAvisoFotos(null);
  }

  function actualizarIdsSincronizados(ids: IdsSincronizados) {
    setFotos((previas) =>
      previas.map((foto) =>
        ids.fotos[foto.id] && foto.remoteId !== ids.fotos[foto.id]
          ? { ...foto, remoteId: ids.fotos[foto.id] }
          : foto,
      ),
    );
    marcarAdjuntosRemotos(ids.adjuntos);
  }

  const {
    estado: estadoBorrador,
    cargando: cargandoBorrador,
    error: errorBorrador,
    conflicto,
    guardarAhora,
    descartar,
    recargarRemoto,
    sobrescribir,
  } = useBorradorTicket({
    usuarioId,
    borradorInicial,
    datos,
    fotos,
    adjuntos,
    hayCambios,
    onCargar: cargarBorrador,
    onSincronizado: actualizarIdsSincronizados,
  });

  useEffect(() => {
    const temporizador = setTimeout(() => {
      setDatos((previos) =>
        previos.fechaHora ? previos : { ...previos, fechaHora: ahoraLocal() },
      );
    }, 0);
    return () => clearTimeout(temporizador);
  }, []);

  useEffect(() => {
    return () => {
      if (temporizadorBusqueda.current) {
        clearTimeout(temporizadorBusqueda.current);
      }
      solicitudBusqueda.current += 1;
    };
  }, []);

  useEffect(() => {
    function cerrarSiHaceClicFuera(evento: PointerEvent) {
      if (!contenedorDireccion.current?.contains(evento.target as Node)) {
        setMostrarSugerencias(false);
      }
    }

    document.addEventListener("pointerdown", cerrarSiHaceClicFuera);
    return () =>
      document.removeEventListener("pointerdown", cerrarSiHaceClicFuera);
  }, []);

  function limpiarError(campo: CampoNuevoTicket) {
    setErrores((previos) => {
      if (!previos[campo]) return previos;
      const siguientes = { ...previos };
      delete siguientes[campo];
      return siguientes;
    });
  }

  function actualizar<C extends keyof DatosNuevoTicket>(
    campo: C,
    valor: DatosNuevoTicket[C],
  ) {
    if (campo === "coordenadas" || campo === "direccion") {
      solicitudGeocodificacion.current += 1;
    }
    setDatos((previos) => ({ ...previos, [campo]: valor }));
    limpiarError(campo);
  }

  function cancelarBusquedaDireccion() {
    if (temporizadorBusqueda.current) {
      clearTimeout(temporizadorBusqueda.current);
      temporizadorBusqueda.current = null;
    }
    solicitudBusqueda.current += 1;
    setBuscandoDireccion(false);
    setSugerenciasDireccion([]);
    setMostrarSugerencias(false);
  }

  function cambiarDireccion(valor: string) {
    actualizar("direccion", valor);
    cancelarBusquedaDireccion();
    if (valor.trim().length < 3) return;

    setBuscandoDireccion(true);
    setMostrarSugerencias(true);
    temporizadorBusqueda.current = setTimeout(() => {
      void buscarSugerencias(valor);
    }, 500);
  }

  async function buscarSugerencias(valor: string) {
    const consulta = valor.trim();
    if (consulta.length < 3) return;

    const solicitud = ++solicitudBusqueda.current;
    const resultados = await buscarDirecciones(consulta);
    if (solicitud !== solicitudBusqueda.current) return;

    setSugerenciasDireccion(resultados);
    setBuscandoDireccion(false);
  }

  function elegirSugerencia(sugerencia: SugerenciaBusqueda) {
    cancelarBusquedaDireccion();
    setConGeocodificacion(true);
    actualizar("direccion", sugerencia.direccion.slice(0, MAX_DIRECCION));
    actualizar(
      "coordenadas",
      formatearCoordenadas(sugerencia.latitud, sugerencia.longitud),
    );
  }

  const contratosEmpresa = contratosDeRut(contratos, datos.empresaRut);
  const contratoVigente = contratosEmpresa.find((contrato) => contrato.vigente);
  const equipoEmpresa = supervisores.filter((s) => s.empresa_rut === datos.empresaRut);
  const inspectoresArea = inspectores.filter((inspector) =>
    inspector.areas.includes(datos.area),
  );
  const prioridadActual = prioridades.find(
    (prioridad) => prioridad.codigo === datos.prioridad,
  );
  const plazoDias = prioridadActual?.dias_habiles ?? 0;

  function manejarCambioEmpresa(empresaRut: string) {
    if (!empresaRut) {
      setDatos((previos) => ({
        ...previos,
        empresaRut: "",
        contrato: "",
      }));
      limpiarError("empresaRut");
      limpiarError("contrato");
      limpiarError("supervisorRut");
      return;
    }

    const contratosDeEmpresa = contratosDeRut(contratos, empresaRut);
    const vigente = contratosDeEmpresa.find((c) => c.vigente);

    setDatos((previos) => ({
      ...previos,
      empresaRut,
      contrato: vigente ? vigente.codigo : "",
    }));
    limpiarError("empresaRut");
    if (vigente) {
      limpiarError("contrato");
      limpiarError("supervisorRut");
    }
  }

  function manejarCambioArea(area: string) {
    setDatos((previos) => ({
      ...previos,
      area,
      responsableId: inspectores.some(
        (inspector) =>
          String(inspector.id) === previos.responsableId &&
          inspector.areas.includes(area),
      )
        ? previos.responsableId
        : "",
    }));
    limpiarError("area");
  }

  function manejarArchivos(evento: ChangeEvent<HTMLInputElement>) {
    const lista = evento.target.files;
    if (!lista || lista.length === 0) return;

    const archivos = Array.from(lista);
    evento.target.value = "";
    void agregarArchivos(archivos);
  }

  async function agregarArchivos(archivos: File[]) {
    const disponibles = Math.max(0, MAX_FOTOS - fotos.length);
    setProcesandoFotos(true);

    try {
      const resultado = await procesarFotos(archivos, disponibles);

      if (resultado.fotos.length > 0) {
        // Un borrador restaurado conserva sus ids `foto-N`; salta los ya usados
        // para no repetir la clave de React.
        const idsUsados = new Set(fotos.map((foto) => foto.id));
        const nuevas = resultado.fotos.map((archivo) => {
          let id: string;
          do {
            id = `foto-${++contadorFotos.current}`;
          } while (idsUsados.has(id));
          idsUsados.add(id);
          return {
            id,
            nombre: archivo.name,
            tamano: archivo.size,
            url: URL.createObjectURL(archivo),
            archivo,
          };
        });
        setFotos((previas) => agregarFotos(previas, nuevas));
        limpiarError("fotos");
        setErroresFotos({ porId: {} });
      }

      setAvisoFotos(mensajeAvisoFotos(resultado));
    } finally {
      setProcesandoFotos(false);
    }
  }

  function eliminarFoto(id: string) {
    const foto = fotos.find((item) => item.id === id);
    if (foto) URL.revokeObjectURL(foto.url);
    setFotos((previas) => quitarFoto(previas, id));
    setErroresFotos({ porId: {} });
  }

  function enfocarPrimerCampo(campos: string[]) {
    const formulario = formularioRef.current;
    if (!formulario) return;

    const primero = Array.from(
      formulario.querySelectorAll<HTMLElement>("[data-campo]"),
    ).find((elemento) => campos.includes(elemento.dataset.campo ?? ""));
    if (!primero) return;

    const reducirMovimiento =
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    primero.scrollIntoView({
      block: "center",
      behavior: reducirMovimiento ? "auto" : "smooth",
    });
    primero
      .querySelector<HTMLElement>(
        'input:not(.sr-only):not([type="hidden"]), [role="combobox"], textarea',
      )
      ?.focus();
  }

  async function manejarUsarUbicacion() {
    if (obteniendoUbicacion) return;
    cancelarBusquedaDireccion();
    setAvisoUbicacion(null);
    setObteniendoUbicacion(true);
    const solicitud = ++solicitudGeocodificacion.current;

    try {
      const ubicacion = await obtenerUbicacion();
      const coordenadas = formatearCoordenadas(
        ubicacion.latitud,
        ubicacion.longitud,
      );
      setDatos((previos) => ({ ...previos, coordenadas }));

      const sugerida = await geocodificarInversa(
        ubicacion.latitud,
        ubicacion.longitud,
      );
      if (solicitud !== solicitudGeocodificacion.current) return;
      if (sugerida) {
        setDatos((previos) => ({
          ...previos,
          direccion: sugerida.direccion || previos.direccion,
        }));
        setConGeocodificacion(true);
      }
    } catch (error) {
      setAvisoUbicacion(
        error instanceof Error
          ? error.message
          : mensajeErrorUbicacion(2),
      );
    } finally {
      setObteniendoUbicacion(false);
    }
  }

  async function manejarCoordenadasDesdeMapa(coordenadas: string) {
    cancelarBusquedaDireccion();
    const punto = parsearCoordenadas(coordenadas);
    actualizar("coordenadas", coordenadas);
    if (!punto) return;

    const solicitud = ++solicitudGeocodificacion.current;
    setConGeocodificacion(false);
    setDatos((previos) => ({ ...previos, direccion: "" }));

    const sugerida = await geocodificarInversa(
      punto.latitud,
      punto.longitud,
    );
    if (solicitud !== solicitudGeocodificacion.current || !sugerida) return;

    setDatos((previos) => ({
      ...previos,
      direccion: sugerida.direccion,
    }));
    setConGeocodificacion(true);
  }

  async function manejarEnvio(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (enviando || procesandoFotos) return;

    const resultado = validarNuevoTicket(datos, fotos);
    if (datos.empresaRut && !contratoVigente) {
      resultado.contrato = "Esta empresa no cuenta con un contrato vigente activo.";
    } else if (contratoVigente && equipoEmpresa.length === 0) {
      resultado.supervisorRut = "La empresa no cuenta con supervisores activos con cuenta habilitada.";
    }
    setErrores(resultado);
    if (Object.keys(resultado).length > 0) {
      enfocarPrimerCampo(Object.keys(resultado));
      return;
    }

    setEnviando(true);
    setErrorGeneral(null);
    const enviadas = fotos.map((foto) => ({ id: foto.id, nombre: foto.nombre }));
    const enviadasAdjuntos = adjuntos.map((adjunto) => ({
      id: adjunto.id,
      nombre: adjunto.nombre,
    }));

    try {
      const respuesta = await fetch("/api/tickets", {
        method: "POST",
        body: construirCuerpoTicket(datos, fotos, adjuntos),
      });

      if (respuesta.status === 201) {
        const cuerpo = (await respuesta.json()) as { codigo?: string };
        if (cuerpo.codigo) {
          setCodigoCreado(cuerpo.codigo);
          void descartar();
        } else {
          setErrorGeneral(mensajeParaEstado(500, null, CONTEXTO_TICKET));
        }
        return;
      }

      const cuerpoRespuesta = await respuesta.json().catch(() => null);

      if (respuesta.status === 400) {
        const { general, ...campos } = mapearErroresBackend(cuerpoRespuesta);
        delete campos.fotos;
        delete campos.adjuntos;
        const erroresArchivos = erroresDeArchivos(
          cuerpoRespuesta,
          enviadas,
          enviadasAdjuntos,
        );
        const hayCampos = Object.keys(campos).length > 0;

        setErrores(campos);
        setErroresFotos(erroresArchivos.fotos);
        marcarErroresAdjuntos(erroresArchivos.adjuntos);
        enfocarPrimerCampo(Object.keys(campos));

        if (general) {
          setErrorGeneral(general);
        } else if (!hayCampos && !erroresArchivos.hay) {
          setErrorGeneral(
            "El servidor no aceptó los datos. Revisa el formulario e intenta nuevamente.",
          );
        }
        return;
      }

      setErrorGeneral(
        mensajeParaEstado(respuesta.status, cuerpoRespuesta, CONTEXTO_TICKET),
      );
    } catch {
      setErrorGeneral(
        "No se pudo conectar con el servidor. Revisa tu conexión.",
      );
    } finally {
      setEnviando(false);
    }
  }

  if (cargandoBorrador) {
    return (
      <Tarjeta className="max-w-xl p-6">
        <p role="status" className="text-sm font-medium text-ink-700">
          Abriendo borrador…
        </p>
      </Tarjeta>
    );
  }

  if (codigoCreado) {
    const nombreEmpresa =
      empresas.find((empresa) => empresa.rut === datos.empresaRut)?.nombre ??
      datos.empresaRut;

    return (
      <Tarjeta className="exito-aparece max-w-xl p-6 sm:p-8">
        <InsigniaExito tamano="lg" />
        <h2
          className="exito-aparece mt-4 text-sm font-semibold text-ink-900"
          style={{ animationDelay: "80ms" }}
        >
          Ticket {codigoCreado} creado correctamente
        </h2>
        <p
          className="exito-aparece mt-1 text-sm text-ink-500"
          style={{ animationDelay: "140ms" }}
        >
          Observación registrada con {fotos.length}{" "}
          {fotos.length === 1 ? "fotografía" : "fotografías"} para{" "}
          {nombreEmpresa}.
        </p>
        <p
          className="exito-aparece mt-2 text-xs text-ink-400"
          style={{ animationDelay: "200ms" }}
        >
          El plazo, el vencimiento y el código fueron asignados por el sistema.
        </p>
        <Link href="/tickets" className={`${botonSecundario} mt-4`}>
          Volver al listado
        </Link>
      </Tarjeta>
    );
  }

  return (
    <form
      ref={formularioRef}
      className="max-w-4xl"
      noValidate
      onSubmit={manejarEnvio}
    >
      <div className="space-y-6">
        <Tarjeta>
          <TarjetaHeader
            title="Fotografías iniciales"
            description="Evidencia de la observación"
          />
          <TarjetaBody>
            <div data-campo="fotos" className="flex flex-col items-center justify-center rounded-lg border-2 border-dashed border-ink-200 bg-ink-50/50 px-4 py-8 text-center">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-verde-50 text-verde">
                <IconoCamara className="h-4 w-4" />
              </span>
              <p className="mt-3 text-sm font-medium text-ink-700">
                Toma una fotografía o elige desde tu galería
              </p>
              <p className="mt-1 text-xs text-ink-400">
                JPG, PNG o HEIC · se optimizan automáticamente
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <label className={botonPrimario}>
                  <IconoCamara className="h-4 w-4" />
                  Tomar foto
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    multiple
                    className="sr-only"
                    onChange={manejarArchivos}
                  />
                </label>
                <label className={botonSecundario}>
                  <IconoImagen className="h-4 w-4" />
                  Desde galería
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    className="sr-only"
                    onChange={manejarArchivos}
                  />
                </label>
              </div>
            </div>

            {procesandoFotos ? (
              <p role="status" className="mt-3 text-xs font-medium text-ink-500">
                Optimizando fotografías…
              </p>
            ) : null}
            {avisoFotos ? (
              <p role="alert" className="mt-3 text-xs font-medium text-red-600">
                {avisoFotos}
              </p>
            ) : null}
            <CuadriculaFotos
              fotos={fotos}
              onQuitar={eliminarFoto}
              errores={erroresFotos}
            />
            {errores.fotos ? (
              <p className="mt-2 text-xs font-medium text-red-600">
                {errores.fotos}
              </p>
            ) : null}
            {fotos.length > 0 ? (
              <p className="mt-2 text-xs text-ink-400">
                {fotos.length} de {MAX_FOTOS} fotografías
              </p>
            ) : null}
          </TarjetaBody>
        </Tarjeta>

        <Tarjeta>
          <TarjetaHeader
            title="Antecedentes"
            description="Documentos que respaldan la observación (opcional)"
          />
          <TarjetaBody>
            <p className="text-xs text-ink-400">
              PDF, Word, Excel, CSV o TXT · hasta {MAX_ADJUNTOS} archivos de
              10 MB
            </p>
            <div className="mt-3">
              <BotonAdjuntarAntecedentes onAgregar={agregarAntecedentes} />
            </div>
            <ListaAdjuntosSeleccionados
              adjuntos={adjuntos}
              onQuitar={quitarAntecedente}
              errores={erroresAdjuntos}
            />
            {avisoAdjuntos ? (
              <p role="alert" className="mt-2 text-xs font-medium text-red-600">
                {avisoAdjuntos}
              </p>
            ) : null}
            {adjuntos.length > 0 ? (
              <p className="mt-2 text-xs text-ink-400">
                {adjuntos.length} de {MAX_ADJUNTOS} antecedentes
              </p>
            ) : null}
          </TarjetaBody>
        </Tarjeta>

        <Tarjeta>
          <TarjetaHeader
            title="Datos del ticket"
            description="Información general de la observación"
          />
          <TarjetaBody>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Campo
                label="Empresa o entidad"
                nombre="empresaRut"
                required
                error={errores.empresaRut}
              >
                <Selector
                  value={datos.empresaRut}
                  onChange={(evento) =>
                    manejarCambioEmpresa(evento.target.value)
                  }
                >
                  <option value="">Seleccionar empresa…</option>
                  {empresas.map((empresa) => (
                    <option key={empresa.rut} value={empresa.rut}>
                      {empresa.nombre}
                    </option>
                  ))}
                </Selector>
              </Campo>
              <Campo
                label="Contrato asociado"
                nombre="contrato"
                required
                error={errores.contrato}
                hint={
                  !datos.empresaRut
                    ? "Selecciona primero la empresa."
                    : contratoVigente
                      ? "Contrato vigente asignado automáticamente."
                      : "La empresa debe tener un contrato vigente."
                }
              >
                {!datos.empresaRut ? (
                  <Selector value="" disabled>
                    <option value="">Seleccionar empresa…</option>
                  </Selector>
                ) : !contratoVigente ? (
                  <div className="rounded-lg border border-amber-300 bg-amber-50 p-2.5 text-xs text-amber-800">
                    Esta empresa no tiene un contrato vigente activo. No es posible crear tickets sin un contrato vigente.
                  </div>
                ) : (
                  <CampoTexto
                    className={readonlyCls}
                    value={`${contratoVigente.codigo} · ${contratoVigente.nombre} (Vigente)`}
                    readOnly
                  />
                )}
              </Campo>
              <Campo
                label="Área responsable"
                nombre="area"
                required
                error={errores.area}
                hint={areaFija ? "Corresponde al área municipal de tu cuenta." : undefined}
              >
                <Selector
                  value={datos.area}
                  disabled={areaFija}
                  className={areaFija ? `${readonlyCls} !font-sans` : undefined}
                  onChange={(evento) => manejarCambioArea(evento.target.value)}
                >
                  <option value="">Seleccionar área…</option>
                  {areas.map((area) => (
                    <option key={area} value={area}>
                      {area}
                    </option>
                  ))}
                </Selector>
              </Campo>
              {puedeAsignarResponsable ? (
                <Campo
                  label="Inspector responsable"
                  nombre="responsableId"
                  error={errores.responsableId}
                  hint="Opcional: si no eliges a nadie, tú quedas como responsable."
                >
                  <Selector
                    value={datos.responsableId ?? ""}
                    disabled={!datos.area}
                    onChange={(evento) =>
                      actualizar("responsableId", evento.target.value)
                    }
                  >
                    <option value="">
                      {datos.area
                        ? "Sin inspector: yo quedo como responsable"
                        : "Selecciona primero el área"}
                    </option>
                    {inspectoresArea.map((inspector) => (
                      <option key={inspector.id} value={String(inspector.id)}>
                        {inspector.nombre}
                      </option>
                    ))}
                  </Selector>
                </Campo>
              ) : null}
              <div data-campo="supervisorRut">
                <EquipoSupervisores supervisores={equipoEmpresa} empresaSeleccionada={Boolean(datos.empresaRut)} contexto="ticket" error={errores.supervisorRut} />
              </div>
              <Campo
                label="Prioridad"
                nombre="prioridad"
                required
                hint="El plazo de subsanación se calcula desde la prioridad"
                error={errores.prioridad}
              >
                <Selector
                  value={datos.prioridad}
                  onChange={(evento) =>
                    actualizar(
                      "prioridad",
                      evento.target.value as DatosNuevoTicket["prioridad"],
                    )
                  }
                >
                  {prioridades.map((prioridad) => (
                    <option key={prioridad.codigo} value={prioridad.codigo}>
                      {prioridad.nombre} · {prioridad.dias_habiles}{" "}
                      {prioridad.dias_habiles === 1 ? "día" : "días"} hábiles
                    </option>
                  ))}
                </Selector>
              </Campo>
              <Campo
                label="Fecha y hora"
                nombre="fechaHora"
                required
                hint={
                  puedeModificarFecha
                    ? "Puedes ajustar la fecha y hora por configuración del administrador."
                    : "Registrada automáticamente por el sistema; no es modificable."
                }
                error={errores.fechaHora}
              >
                {puedeModificarFecha ? (
                  <CampoTexto
                    type="datetime-local"
                    value={datos.fechaHora}
                    onChange={(evento) =>
                      actualizar("fechaHora", evento.target.value)
                    }
                  />
                ) : (
                  <CampoTexto
                    className={readonlyCls}
                    value={formatearFechaHora(datos.fechaHora)}
                    readOnly
                  />
                )}
              </Campo>
              <Campo
                label="Plazo para subsanar"
                hint="Calculado automáticamente desde la prioridad"
              >
                <CampoTexto
                  className={readonlyCls}
                  value={plazoDias === 1 ? "1 día hábil" : `${plazoDias} días hábiles`}
                  readOnly
                />
              </Campo>
              <Campo
                label="Fecha de vencimiento"
                hint="Calculada desde el día siguiente al registro, en días hábiles"
              >
                <CampoTexto
                  className={readonlyCls}
                  value={calcularVencimiento(datos.fechaHora, plazoDias)}
                  readOnly
                />
              </Campo>
              <Campo label="Usuario creador">
                <CampoTexto
                  className={`${readonlyCls} !font-sans`}
                  value={creador}
                  readOnly
                />
              </Campo>
              <div className="sm:col-span-2">
                <Campo
                  label="Descripción de la observación"
                  nombre="descripcion"
                  required
                  hint={`Máximo ${MAX_TEXTO_LARGO.toLocaleString("es-CL")} caracteres.`}
                  error={errores.descripcion}
                >
                  <CampoTextoArea
                    placeholder="Describa la observación detectada en terreno, indicando el incumplimiento y su ubicación exacta…"
                    maxLength={MAX_TEXTO_LARGO}
                    value={datos.descripcion}
                    onChange={(evento) =>
                      actualizar("descripcion", evento.target.value)
                    }
                  />
                </Campo>
              </div>
            </div>
          </TarjetaBody>
        </Tarjeta>

        <Tarjeta>
          <TarjetaHeader
            title="Ubicación"
            description="Geolocalización del hallazgo"
          />
          <TarjetaBody className="space-y-3">
            <Boton
              type="button"
              variant="secondary"
              className="w-full"
              disabled={obteniendoUbicacion}
              onClick={manejarUsarUbicacion}
              icon={<IconoUbicacion className="h-4 w-4" />}
            >
              {obteniendoUbicacion
                ? "Obteniendo ubicación…"
                : "Usar mi ubicación (GPS)"}
            </Boton>
            {avisoUbicacion ? (
              <p role="alert" className="text-center text-xs font-medium text-red-600">
                {avisoUbicacion}
              </p>
            ) : null}
            <div ref={contenedorDireccion} className="space-y-2">
              <Campo
                label="Dirección"
                nombre="direccion"
                required
                error={errores.direccion}
              >
                <CampoTexto
                  placeholder="Av. Principal 1220"
                  maxLength={MAX_DIRECCION}
                  autoComplete="off"
                  value={datos.direccion}
                  onChange={(evento) => cambiarDireccion(evento.target.value)}
                />
              </Campo>
              {mostrarSugerencias ? (
                <SugerenciasDireccion
                  sugerencias={sugerenciasDireccion}
                  buscando={buscandoDireccion}
                  onElegir={elegirSugerencia}
                />
              ) : null}
            </div>
            <Campo
              label="Referencia"
              nombre="referencia"
              error={errores.referencia}
            >
              <CampoTexto
                placeholder="Frente a acceso de estacionamiento"
                maxLength={MAX_REFERENCIA}
                value={datos.referencia}
                onChange={(evento) =>
                  actualizar("referencia", evento.target.value)
                }
              />
            </Campo>
            <Campo
              label="Coordenadas"
              nombre="coordenadas"
              error={errores.coordenadas}
            >
              <CampoTexto
                className="font-mono text-sm"
                placeholder="-33.4421, -70.6534"
                value={datos.coordenadas}
                onChange={(evento) =>
                  actualizar("coordenadas", evento.target.value)
                }
              />
            </Campo>
            <MapaReferencial
              coords={datos.coordenadas || undefined}
              onCoordsChange={manejarCoordenadasDesdeMapa}
            />
            {conGeocodificacion ? (
              <p className="text-center text-xs text-ink-400">
                Dirección sugerida por © Colaboradores de{" "}
                <a
                  href="https://www.openstreetmap.org/copyright"
                  target="_blank"
                  rel="noreferrer"
                  className="underline hover:text-ink-600"
                >
                  OpenStreetMap
                </a>
                . Puedes editarlos libremente.
              </p>
            ) : null}
          </TarjetaBody>
        </Tarjeta>
      </div>

      {errorGeneral ? (
        <p
          role="alert"
          className="mt-5 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-700"
        >
          {errorGeneral}
        </p>
      ) : null}

      {conflicto ? (
        <div className="mt-5 rounded-lg border border-amarillo-100 bg-amarillo-50 px-3 py-3 text-amarillo">
          <p className="text-sm font-semibold">
            Hay una versión más reciente de este borrador en otro equipo.
          </p>
          <p className="mt-1 text-xs">
            Revisa la versión guardada o conserva los cambios que hiciste aquí.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Boton
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => void recargarRemoto()}
            >
              Ver versión más reciente
            </Boton>
            <Boton
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => void sobrescribir()}
            >
              Conservar mis cambios
            </Boton>
          </div>
        </div>
      ) : null}

      {errorBorrador ? (
        <p role="alert" className="mt-5 text-sm font-medium text-red-600">
          {errorBorrador}
        </p>
      ) : null}

      <div className="mt-6 flex flex-col gap-3 border-t border-ink-200/60 pt-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-h-5 text-xs text-ink-500">
          {estadoBorrador !== "inactivo" ? (
            <p
              role="status"
              className={
                estadoBorrador === "conflicto"
                  ? "font-medium text-amarillo"
                  : undefined
              }
            >
              {mensajeEstadoBorrador(estadoBorrador)}
            </p>
          ) : null}
        </div>
        <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-end">
          <Link href="/tickets" className={botonGhost}>
            Cancelar
          </Link>
          <Boton
            type="button"
            variant="secondary"
            disabled={
              enviando ||
              estadoBorrador === "sincronizando" ||
              !hayContenidoBorrador(datos, fotos.length, adjuntos.length)
            }
            onClick={() => void guardarAhora()}
          >
            Guardar borrador
          </Boton>
          <Boton
            type="submit"
            disabled={
              enviando ||
              procesandoFotos ||
              cargandoBorrador ||
              (Boolean(datos.empresaRut) && (!contratoVigente || equipoEmpresa.length === 0))
            }
            icon={<IconoMas className="h-4 w-4" />}
          >
            {enviando
              ? "Creando…"
              : procesandoFotos
                ? "Procesando fotos…"
                : "Crear ticket"}
          </Boton>
        </div>
      </div>
    </form>
  );
}
