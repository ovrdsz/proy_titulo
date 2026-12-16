import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { Logo } from "@/components/logo";
import { Tarjeta } from "@/components/ui/tarjeta";

export const metadata: Metadata = {
  title: "Privacidad y protección de datos",
  description:
    "Información sobre el tratamiento de datos personales en la plataforma de fiscalización de contratos municipales.",
};

function Seccion({
  titulo,
  children,
}: {
  titulo: string;
  children: ReactNode;
}) {
  return (
    <section className="mt-6 first:mt-0">
      <h2 className="text-sm font-bold tracking-tight text-ink-900">
        {titulo}
      </h2>
      <div className="mt-1.5 space-y-2 text-sm leading-relaxed text-ink-600">
        {children}
      </div>
    </section>
  );
}

export default function PrivacidadPage() {
  return (
    <div className="flex min-h-dvh flex-col bg-paper">
      <header className="border-b border-ink-200/60 bg-surface/70 backdrop-blur">
        <div className="mx-auto flex h-14 w-full max-w-2xl items-center justify-between gap-3 px-4 sm:px-6">
          <Logo size="sm" />
          <Link
            href="/"
            className="rounded-sm text-xs font-medium text-ink-500 underline-offset-2 transition-colors hover:text-ink-800 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-verde-600 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            Volver al inicio
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        <h1 className="text-lg font-bold tracking-tight text-ink-900">
          Privacidad y protección de datos
        </h1>
        <p className="mt-1 text-sm leading-relaxed text-ink-500">
          Información sobre cómo la Municipalidad trata los datos personales que
          se ingresan en la plataforma de fiscalización de contratos, conforme a
          la Ley N° 19.628 sobre protección de datos personales.
        </p>

        <Tarjeta className="mt-4 p-5 sm:p-6">
          <Seccion titulo="Responsable del tratamiento">
            <p>
              El responsable es la Ilustre Municipalidad de Nacimiento, a través
              del Departamento de Fiscalización. Las consultas y solicitudes
              sobre datos personales se atienden por los canales oficiales de la
              Municipalidad.
            </p>
          </Seccion>

          <Seccion titulo="Datos que se tratan">
            <ul className="list-disc space-y-1 pl-5">
              <li>
                Usuarios municipales y supervisores de empresas: nombre, correo
                electrónico, teléfono, cargo o rol y credenciales de acceso.
              </li>
              <li>
                Empresas y contratos: razón social, RUT, datos de contacto y
                antecedentes contractuales.
              </li>
              <li>
                Tickets y actuaciones: observaciones, respuestas, comentarios,
                fotografías, documentos, direcciones y coordenadas.
              </li>
              <li>
                Ubicación del dispositivo: solo cuando la persona autoriza el
                permiso de geolocalización del navegador. Si lo rechaza, la
                ubicación se ingresa de forma manual.
              </li>
              <li>
                Registros de actividad: fecha, hora y usuario de cada actuación,
                necesarios para el historial y la seguridad del sistema.
              </li>
            </ul>
          </Seccion>

          <Seccion titulo="Finalidades">
            <p>
              Los datos se usan para gestionar las observaciones de
              fiscalización, comunicar el avance de los tickets, permitir la
              consulta pública mediante enlaces restringidos, generar reportes
              internos y resguardar la seguridad y trazabilidad del sistema. No
              se utilizan para fines distintos de los aquí indicados.
            </p>
          </Seccion>

          <Seccion titulo="Base de licitud">
            <p>
              El tratamiento se sustenta en el cumplimiento de las funciones que
              la ley asigna a la Municipalidad y en la relación contractual o
              normativa asociada a cada fiscalización. El uso de la ubicación
              del dispositivo se basa en el consentimiento de la persona, que
              puede revocarse desactivando el permiso en el navegador.
            </p>
          </Seccion>

          <Seccion titulo="Comunicaciones y acceso">
            <p>
              Los datos son accesibles para el personal municipal autorizado y
              para los supervisores de la empresa a la que corresponde cada
              ticket. La consulta pública muestra los antecedentes del ticket
              mediante un enlace temporal de un solo uso. También pueden
              acceder proveedores tecnológicos que prestan servicios de correo,
              mapas o alojamiento, sujetos a deberes de confidencialidad, y
              terceros cuando lo exija la ley.
            </p>
          </Seccion>

          <Seccion titulo="Conservación">
            <p>
              Los datos se conservan mientras el ticket o contrato se encuentre
              vigente y durante los plazos de conservación que establece la
              normativa aplicable. Cumplidos esos plazos, se eliminan o se
              anonimizan.
            </p>
          </Seccion>

          <Seccion titulo="Derechos de las personas">
            <p>
              Puedes solicitar el acceso a tus datos, su rectificación,
              supresión, oposición o portabilidad, así como revocar el
              consentimiento cuando corresponda. Las solicitudes se presentan
              por los canales oficiales de la Municipalidad. Si consideras que
              el tratamiento no cumple la normativa, puedes reclamar ante la
              Agencia de Protección de Datos Personales.
            </p>
          </Seccion>

          <Seccion titulo="Cookies y preferencias">
            <p>
              La plataforma usa cookies de sesión estrictamente necesarias para
              mantener el inicio de sesión y guarda en el navegador la
              preferencia de tema claro u oscuro. No se usan cookies
              publicitarias ni de seguimiento.
            </p>
          </Seccion>

          <Seccion titulo="Actualizaciones">
            <p>
              Esta política puede actualizarse para reflejar cambios en la
              plataforma o en la normativa. La versión vigente y su fecha se
              muestran en esta página.
            </p>
            <p className="text-xs text-ink-400">
              Versión 1.0 · diciembre de 2026
            </p>
          </Seccion>
        </Tarjeta>
      </main>
    </div>
  );
}
