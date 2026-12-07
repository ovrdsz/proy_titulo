import type { Metadata } from "next";

import { MapaTicketsCliente } from "@/components/mapa-tickets/mapa-tickets";
import { listarTicketsMapa } from "@/lib/tickets-servidor";

export const metadata: Metadata = {
  title: "Mapa de tickets",
};

export default async function MapaTicketsPage() {
  const tickets = await listarTicketsMapa();

  return <MapaTicketsCliente tickets={tickets} />;
}
