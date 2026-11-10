import type { EventoBitacora, Ticket } from "./tipos";

export const BITACORAS: Record<string, EventoBitacora[]> = {
  "FIS-2026-0147": [
    {
      id: 1,
      tipo: "CREACION",
      autor: "Carolina Vega",
      rol: "Usuario municipal · Obras Municipales",
      fecha: "14 mar 2026",
      hora: "09:18",
      texto:
        "Se registra observación en terreno. Se adjuntan fotografías de las fisuras detectadas y de la zona con acumulación de escombros sin retirar.",
      estadoHasta: "ABIERTO",
      fotos: ["IMG_1034.jpg", "IMG_1035.jpg"],
    },
    {
      id: 2,
      tipo: "COMENTARIO",
      autor: "Sistema",
      rol: "Notificación automática",
      fecha: "14 mar 2026",
      hora: "09:20",
      texto:
        "Se notificó a la supervisora Patricia Muñoz (Constructora Los Andes SpA) y se envió copia al encargado de Obras Municipales.",
    },
    {
      id: 3,
      tipo: "RESPUESTA",
      autor: "Patricia Muñoz",
      rol: "Supervisora · Constructora Los Andes SpA",
      fecha: "16 mar 2026",
      hora: "10:05",
      texto:
        "Se informa inicio de trabajos de reparación del tramo observado. Se adjunta registro fotográfico y programa de trabajo actualizado.",
      estadoDesde: "ABIERTO",
      estadoHasta: "RESPONDIDO",
      fotos: ["IMG_2041.jpg", "IMG_2042.jpg"],
    },
    {
      id: 4,
      tipo: "SOLICITUD_SUBSANACION",
      autor: "Carolina Vega",
      rol: "Usuario municipal · Obras Municipales",
      fecha: "17 mar 2026",
      hora: "09:15",
      texto:
        "Revisados los antecedentes, la reparación no acredita el espesor de carpeta asfáltica indicado en las especificaciones técnicas. Se solicita nueva subsanación del tramo observado y retiro completo de escombros del sector sur.",
      estadoDesde: "RESPONDIDO",
      estadoHasta: "REQUIERE_NUEVA_SUBSANACION",
    },
  ],
  "FIS-2026-0146": [
    {
      id: 1,
      tipo: "CREACION",
      autor: "Jorge Paredes",
      rol: "Supervisor · Tránsito",
      fecha: "02 mar 2026",
      hora: "15:30",
      texto:
        "Se registra observación en terreno: el contratista no ejecutó la señalética provisoria exigida para el corte de calzada.",
      estadoHasta: "ABIERTO",
      fotos: ["IMG_1102.jpg"],
    },
    {
      id: 2,
      tipo: "COMENTARIO",
      autor: "Sistema",
      rol: "Notificación automática",
      fecha: "02 mar 2026",
      hora: "15:32",
      texto:
        "Se notificó al supervisor Carlos Herrera (Pavimentos Urbanos Ltda.) y se envió copia al encargado de Tránsito.",
    },
    {
      id: 3,
      tipo: "COMENTARIO",
      autor: "Sistema",
      rol: "Recordatorio automático",
      fecha: "06 mar 2026",
      hora: "08:00",
      texto:
        "Recordatorio: el ticket vence mañana 07 mar 2026 y la empresa aún no registra respuesta.",
    },
    {
      id: 4,
      tipo: "VENCIMIENTO",
      autor: "Sistema",
      rol: "Proceso automático",
      fecha: "07 mar 2026",
      hora: "08:00",
      texto:
        "El plazo otorgado venció sin respuesta de la empresa. El ticket permanece abierto a la espera de subsanación.",
      estadoDesde: "ABIERTO",
      estadoHasta: "VENCIDO",
    },
  ],
  "FIS-2026-0145": [
    {
      id: 1,
      tipo: "CREACION",
      autor: "Marcela Ríos",
      rol: "Usuario municipal · Medio Ambiente",
      fecha: "10 mar 2026",
      hora: "11:02",
      texto:
        "Se registra observación: riego insuficiente en paños de césped recién instalados en Parque Oriente.",
      estadoHasta: "ABIERTO",
      fotos: ["IMG_1180.jpg", "IMG_1181.jpg"],
    },
    {
      id: 2,
      tipo: "COMENTARIO",
      autor: "Sistema",
      rol: "Notificación automática",
      fecha: "10 mar 2026",
      hora: "11:05",
      texto:
        "Se notificó a la supervisora Andrea Rojas (Servicios Integrales Verde Sur SpA).",
    },
    {
      id: 3,
      tipo: "RESPUESTA",
      autor: "Andrea Rojas",
      rol: "Supervisora · Servicios Integrales Verde Sur SpA",
      fecha: "16 mar 2026",
      hora: "15:40",
      texto:
        "Se reprogramó el calendario de riego del sector sur y se repondrán las especies perdidas. Se adjunta registro fotográfico y programa de riego.",
      estadoDesde: "ABIERTO",
      estadoHasta: "RESPONDIDO",
      fotos: ["IMG_3010.jpg"],
    },
  ],
  "FIS-2026-0143": [
    {
      id: 1,
      tipo: "CREACION",
      autor: "Jorge Paredes",
      rol: "Supervisor · Tránsito",
      fecha: "26 feb 2026",
      hora: "13:20",
      texto:
        "Se registra observación: soleras dañadas y demarcación vial desgastada en el cruce peatonal de calle Balmaceda.",
      estadoHasta: "ABIERTO",
      fotos: ["IMG_0922.jpg", "IMG_0923.jpg"],
    },
    {
      id: 2,
      tipo: "COMENTARIO",
      autor: "Sistema",
      rol: "Notificación automática",
      fecha: "26 feb 2026",
      hora: "13:22",
      texto:
        "Se notificó al supervisor Felipe Contreras (Mantención Vial del Centro Ltda.).",
    },
    {
      id: 3,
      tipo: "RESPUESTA",
      autor: "Felipe Contreras",
      rol: "Supervisor · Mantención Vial del Centro Ltda.",
      fecha: "03 mar 2026",
      hora: "09:30",
      texto:
        "Se ejecutó la reposición de soleras y la restauración de la demarcación vial según catastro entregado. Se adjuntan fotografías.",
      estadoDesde: "ABIERTO",
      estadoHasta: "RESPONDIDO",
      fotos: ["IMG_3305.jpg", "IMG_3306.jpg"],
    },
    {
      id: 4,
      tipo: "CONFORMIDAD",
      autor: "Jorge Paredes",
      rol: "Supervisor · Tránsito",
      fecha: "04 mar 2026",
      hora: "17:45",
      texto:
        "Verificado en terreno: soleras repuestas y demarcación restaurada según especificación técnica.",
      estadoDesde: "RESPONDIDO",
      estadoHasta: "SUBSANADO_CONFORME",
    },
    {
      id: 5,
      tipo: "CIERRE",
      autor: "Jorge Paredes",
      rol: "Supervisor · Tránsito",
      fecha: "04 mar 2026",
      hora: "17:45",
      texto: "Ticket cerrado con conformidad.",
      estadoDesde: "SUBSANADO_CONFORME",
      estadoHasta: "CERRADO",
    },
  ],
  "FIS-2026-0142": [
    {
      id: 1,
      tipo: "CREACION",
      autor: "Marcela Ríos",
      rol: "Usuario municipal · Medio Ambiente",
      fecha: "18 feb 2026",
      hora: "10:15",
      texto:
        "Se registra observación: árboles podados sin retiro oportuno de residuos vegetales en el perímetro de la plaza.",
      estadoHasta: "ABIERTO",
      fotos: ["IMG_0871.jpg"],
    },
    {
      id: 2,
      tipo: "COMENTARIO",
      autor: "Sistema",
      rol: "Notificación automática",
      fecha: "18 feb 2026",
      hora: "10:17",
      texto:
        "Se notificó a la supervisora Andrea Rojas (Servicios Integrales Verde Sur SpA).",
    },
    {
      id: 3,
      tipo: "RESPUESTA",
      autor: "Andrea Rojas",
      rol: "Supervisora · Servicios Integrales Verde Sur SpA",
      fecha: "23 feb 2026",
      hora: "14:10",
      texto:
        "Se retiró la totalidad de los residuos vegetales. Se adjunta registro fotográfico de la faena.",
      estadoDesde: "ABIERTO",
      estadoHasta: "RESPONDIDO",
      fotos: ["IMG_3420.jpg"],
    },
    {
      id: 4,
      tipo: "CONFORMIDAD",
      autor: "Marcela Ríos",
      rol: "Usuario municipal · Medio Ambiente",
      fecha: "24 feb 2026",
      hora: "16:20",
      texto: "Residuos retirados en su totalidad. Se otorga conformidad.",
      estadoDesde: "RESPONDIDO",
      estadoHasta: "SUBSANADO_CONFORME",
    },
    {
      id: 5,
      tipo: "CIERRE",
      autor: "Marcela Ríos",
      rol: "Usuario municipal · Medio Ambiente",
      fecha: "24 feb 2026",
      hora: "16:20",
      texto: "Ticket cerrado con conformidad.",
      estadoDesde: "SUBSANADO_CONFORME",
      estadoHasta: "CERRADO",
    },
  ],
  "FIS-2026-0139": [
    {
      id: 1,
      tipo: "CREACION",
      autor: "Jorge Paredes",
      rol: "Supervisor · Obras Municipales",
      fecha: "09 mar 2026",
      hora: "14:25",
      texto:
        "Se registra observación: grietas en vereda de acceso principal con riesgo de tropiezo. Se requiere reposición del tramo dañado.",
      estadoHasta: "ABIERTO",
      fotos: ["IMG_0750.jpg"],
    },
    {
      id: 2,
      tipo: "COMENTARIO",
      autor: "Sistema",
      rol: "Notificación automática",
      fecha: "09 mar 2026",
      hora: "14:27",
      texto:
        "Se notificó al supervisor Felipe Contreras (Mantención Vial del Centro Ltda.).",
    },
  ],
};

export function getBitacora(ticket: Ticket): EventoBitacora[] {
  const personalizada = BITACORAS[ticket.codigo];
  if (personalizada) return personalizada;
  return [
    {
      id: 1,
      tipo: "CREACION",
      autor: ticket.creador,
      rol: "Usuario municipal",
      fecha: ticket.fechaCreacion,
      hora: ticket.horaCreacion,
      texto: ticket.descripcion,
      estadoHasta: "ABIERTO",
    },
    {
      id: 2,
      tipo: "COMENTARIO",
      autor: "Sistema",
      rol: "Notificación automática",
      fecha: ticket.fechaCreacion,
      hora: ticket.horaCreacion,
      texto: `Se notificó al supervisor ${ticket.supervisor} (${ticket.empresa}).`,
    },
  ];
}
