"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ModalResultado } from "@/components/admin/modal-resultado";
import { MapaReferencial } from "@/components/mapa-simulado";
import { SugerenciasDireccion } from "@/components/sugerencias-direccion";
import { Boton } from "@/components/ui/boton";
import { Campo, CampoTexto, CampoTextoArea } from "@/components/ui/campo";
import { Selector } from "@/components/ui/selector";
import { etiquetaEmpresa, type EmpresaDTO } from "@/lib/contratos";
import type { Contrato } from "@/lib/datos/tipos";
import {
  buscarDirecciones,
  geocodificarInversa,
  type SugerenciaBusqueda,
} from "@/lib/geocodificacion";
import { MAX_DIRECCION } from "@/lib/limites";
import { formatearDiasHabiles, type TicketConFotos } from "@/lib/tickets";
import { formatearCoordenadas, parsearCoordenadas } from "@/lib/ubicacion";
import {
  construirCuerpoEdicion,
  validarEdicionTicket,
  type DatosEditarTicket,
  type ErroresEditarTicket,
} from "@/lib/editar-ticket";
import { calcularVencimiento, mapearErroresBackend } from "@/lib/nuevo-ticket";

interface PrioridadOpcion {
  codigo: string;
  nombre: string;
  dias_habiles: number;
}

interface InspectorOpcion {
  id: number;
  nombre: string;
  areas: string[];
}

interface Props {
  ticket: TicketConFotos;
  empresas: EmpresaDTO[];
  contratos: Contrato[];
  inspectores?: InspectorOpcion[];
  areas: string[];
  prioridades: PrioridadOpcion[];
  puedeModificarFecha: boolean;
  areaFija: boolean;
  puedeAsignarResponsable?: boolean;
}

interface Resultado {
  variante: "exito" | "error";
  titulo: string;
  detalle: string;
}

export function FormularioEditarTicket({
  ticket,
  empresas,
  contratos,
  inspectores = [],
  areas,
  prioridades,
  puedeModificarFecha,
  areaFija,
  puedeAsignarResponsable = false,
}: Props) {
  const router = useRouter();
  const [datos, setDatos] = useState<DatosEditarTicket>({
    empresaRut: ticket.empresaRut ?? "",
    contrato: ticket.contrato ?? "",
    area: areaFija ? (areas[0] ?? ticket.area) : ticket.area,
    responsableId: undefined,
    prioridad: ticket.prioridad,
    fechaObservacion: ticket.fechaObservacion ?? "",
    descripcion: ticket.descripcion,
    direccion: ticket.direccion,
    sector: ticket.sector,
    referencia: ticket.referencia,
    coordenadas: ticket.coordenadas,
  });
  const [errores, setErrores] = useState<ErroresEditarTicket>({});
  const [enviando, setEnviando] = useState(false);
  const [resultado, setResultado] = useState<Resultado | null>(null);
  const [conGeocodificacion, setConGeocodificacion] = useState(false);
  const [sugerenciasDireccion, setSugerenciasDireccion] = useState<
    SugerenciaBusqueda[]
  >([]);
  const [buscandoDireccion, setBuscandoDireccion] = useState(false);
  const [mostrarSugerencias, setMostrarSugerencias] = useState(false);
  const solicitudGeocodificacion = useRef(0);
  const solicitudBusqueda = useRef(0);
  const contenedorDireccion = useRef<HTMLDivElement>(null);
  const temporizadorBusqueda = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );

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

  function actualizar<C extends keyof DatosEditarTicket>(
    campo: C,
    valor: DatosEditarTicket[C],
  ) {
    if (campo === "coordenadas" || campo === "direccion") {
      solicitudGeocodificacion.current += 1;
    }
    setDatos((previos) => ({ ...previos, [campo]: valor }));
    setErrores((previos) => {
      if (!previos[campo]) return previos;
      const siguientes = { ...previos };
      delete siguientes[campo];
      return siguientes;
    });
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

  function cambiarEmpresa(empresaRut: string) {
    const vigente = contratos.find(
      (contrato) => contrato.rutEmpresa === empresaRut && contrato.vigente,
    );
    setDatos((previos) => ({
      ...previos,
      empresaRut,
      contrato: vigente?.codigo ?? "",
    }));
    setErrores((previos) => ({ ...previos, empresaRut: undefined, contrato: undefined }));
  }

  function cambiarArea(area: string) {
    setDatos((previos) => ({
      ...previos,
      area,
      responsableId: area === ticket.area ? undefined : "",
    }));
    setErrores((previos) => ({
      ...previos,
      area: undefined,
      responsableId: undefined,
    }));
  }

  async function guardar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (enviando) return;

    const validacion = validarEdicionTicket(datos, {
      areaOriginal: ticket.area,
      requiereResponsable: puedeAsignarResponsable,
    });
    if (Object.keys(validacion).length > 0) {
      setErrores(validacion);
      return;
    }

    setEnviando(true);
    setResultado(null);
    setErrores({});
    try {
      const respuesta = await fetch(
        `/api/tickets/${encodeURIComponent(ticket.codigo)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(construirCuerpoEdicion(datos)),
        },
      );

      if (!respuesta.ok) {
        let cuerpo: unknown = null;
        try {
          cuerpo = await respuesta.json();
        } catch {
          cuerpo = null;
        }
        const erroresBackend = mapearErroresBackend(cuerpo);
        if (Object.keys(erroresBackend).length > 0) {
          setErrores(erroresBackend);
          return;
        }
        setResultado({
          variante: "error",
          titulo: "No se pudo guardar",
          detalle:
            "No se pudo actualizar el ticket. Revisa los datos e intenta nuevamente.",
        });
        return;
      }

      setResultado({
        variante: "exito",
        titulo: "Ticket actualizado",
        detalle: "Los cambios quedaron registrados en la bitácora.",
      });
    } catch {
      setResultado({
        variante: "error",
        titulo: "No se pudo guardar",
        detalle: "No se pudo conectar con el servidor. Intenta nuevamente.",
      });
    } finally {
      setEnviando(false);
    }
  }

  function cerrarResultado() {
    if (resultado?.variante === "exito") {
      router.push(`/tickets/${encodeURIComponent(ticket.codigo)}`);
      router.refresh();
      return;
    }
    setResultado(null);
  }

  const contratosEmpresa = contratos.filter(
    (contrato) => contrato.rutEmpresa === datos.empresaRut,
  );
  const prioridadActual = prioridades.find(
    (prioridad) => prioridad.codigo === datos.prioridad,
  );
  const inspectoresArea = inspectores.filter((inspector) =>
    inspector.areas.includes(datos.area),
  );
  const cambioArea = datos.area !== ticket.area;

  return (
    <>
      <form
        onSubmit={guardar}
        className="space-y-5 rounded-xl border border-ink-200/70 bg-surface p-5 shadow-tarjeta"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Campo label="Empresa" required error={errores.empresaRut} nombre="empresaRut">
            <Selector
              name="empresa_rut"
              value={datos.empresaRut}
              onChange={(evento) => cambiarEmpresa(evento.target.value)}
            >
              <option value="">Selecciona una empresa</option>
              {empresas.map((empresa) => (
                <option key={empresa.rut} value={empresa.rut}>
                  {etiquetaEmpresa(empresa, empresas)}
                </option>
              ))}
            </Selector>
          </Campo>

          <Campo label="Contrato" required error={errores.contrato} nombre="contrato">
            <Selector
              name="contrato"
              value={datos.contrato}
              onChange={(evento) => actualizar("contrato", evento.target.value)}
              disabled={!datos.empresaRut}
            >
              <option value="">Selecciona un contrato</option>
              {contratosEmpresa.map((contrato) => (
                <option
                  key={contrato.codigo}
                  value={contrato.codigo}
                  disabled={!contrato.vigente}
                >
                  {contrato.codigo} · {contrato.nombre}
                  {contrato.vigente ? " (Vigente)" : " (Fuera de vigencia)"}
                </option>
              ))}
            </Selector>
          </Campo>

          <Campo label="Área responsable" required error={errores.area} nombre="area">
            <Selector
              name="area"
              value={datos.area}
              onChange={(evento) => cambiarArea(evento.target.value)}
              disabled={areaFija}
            >
              {areas.map((area) => (
                <option key={area} value={area}>
                  {area}
                </option>
              ))}
            </Selector>
          </Campo>

          {puedeAsignarResponsable && cambioArea ? (
            <Campo
              label="Inspector responsable"
              required
              error={errores.responsableId}
              nombre="responsableId"
              hint="Debe pertenecer al área de destino."
            >
              <Selector
                name="responsable_id"
                value={datos.responsableId ?? ""}
                disabled={!datos.area}
                onChange={(evento) =>
                  actualizar("responsableId", evento.target.value)
                }
              >
                <option value="">Selecciona un inspector</option>
                {inspectoresArea.map((inspector) => (
                  <option key={inspector.id} value={String(inspector.id)}>
                    {inspector.nombre}
                  </option>
                ))}
              </Selector>
            </Campo>
          ) : null}

          <Campo
            label="Prioridad"
            required
            error={errores.prioridad}
            nombre="prioridad"
            hint={
              prioridadActual
                ? `El vencimiento se recalcula con ${formatearDiasHabiles(prioridadActual.dias_habiles)}.`
                : undefined
            }
          >
            <Selector
              name="prioridad"
              value={datos.prioridad}
              onChange={(evento) => actualizar("prioridad", evento.target.value)}
            >
              {prioridades.map((prioridad) => (
                <option key={prioridad.codigo} value={prioridad.codigo}>
                  {prioridad.nombre} · {formatearDiasHabiles(prioridad.dias_habiles)}
                </option>
              ))}
            </Selector>
          </Campo>

          <Campo
            label="Fecha de observación"
            required
            error={errores.fechaObservacion}
            nombre="fechaObservacion"
            hint={
              puedeModificarFecha
                ? undefined
                : "Solo el administrador puede modificar esta fecha."
            }
          >
            <CampoTexto
              type="date"
              disabled={!puedeModificarFecha}
              value={datos.fechaObservacion.slice(0, 10)}
              onChange={(evento) =>
                actualizar("fechaObservacion", evento.target.value)
              }
            />
          </Campo>

          <Campo
            label="Vencimiento calculado"
            hint="Se recalcula al cambiar la prioridad o la fecha de observación."
          >
            <CampoTexto
              readOnly
              value={
                prioridadActual
                  ? calcularVencimiento(
                      `${datos.fechaObservacion.slice(0, 10)}T00:00`,
                      prioridadActual.dias_habiles,
                    )
                  : "—"
              }
            />
          </Campo>
        </div>

        <Campo
          label="Descripción"
          required
          error={errores.descripcion}
          nombre="descripcion"
        >
          <CampoTextoArea
            value={datos.descripcion}
            onChange={(evento) => actualizar("descripcion", evento.target.value)}
          />
        </Campo>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div ref={contenedorDireccion}>
            <Campo
              label="Dirección"
              required
              error={errores.direccion}
              nombre="direccion"
            >
              <CampoTexto
                maxLength={MAX_DIRECCION}
                autoComplete="off"
                value={datos.direccion}
                onChange={(evento) => cambiarDireccion(evento.target.value)}
              />
            </Campo>
            {mostrarSugerencias ? (
              <div className="mt-2">
                <SugerenciasDireccion
                  sugerencias={sugerenciasDireccion}
                  buscando={buscandoDireccion}
                  onElegir={elegirSugerencia}
                />
              </div>
            ) : null}
          </div>
          <Campo
            label="Referencia de ubicación"
            error={errores.referencia}
            nombre="referencia"
          >
            <CampoTexto
              value={datos.referencia}
              onChange={(evento) => actualizar("referencia", evento.target.value)}
            />
          </Campo>
          <Campo
            label="Coordenadas"
            error={errores.coordenadas}
            nombre="coordenadas"
            hint="Formato: latitud, longitud."
          >
            <CampoTexto
              value={datos.coordenadas}
              onChange={(evento) => actualizar("coordenadas", evento.target.value)}
            />
          </Campo>
        </div>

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

        {errores.general ? (
          <p role="alert" className="text-sm font-medium text-red-600">
            {errores.general}
          </p>
        ) : null}

        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-ink-100 pt-4">
          <Boton
            type="button"
            variant="ghost"
            onClick={() => router.push(`/tickets/${encodeURIComponent(ticket.codigo)}`)}
            disabled={enviando}
          >
            Cancelar
          </Boton>
          <Boton type="submit" disabled={enviando}>
            {enviando ? "Guardando…" : "Guardar cambios"}
          </Boton>
        </div>
      </form>

      {resultado ? (
        <ModalResultado
          variante={resultado.variante}
          titulo={resultado.titulo}
          detalle={resultado.detalle}
          autoCerrar={resultado.variante === "exito" ? 1_800 : 0}
          onCerrar={cerrarResultado}
        />
      ) : null}
    </>
  );
}
