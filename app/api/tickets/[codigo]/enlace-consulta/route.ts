import { llamarBackend } from "@/lib/backend-servidor";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ codigo: string }> },
) {
  const { codigo } = await params;

  return llamarBackend(
    `/api/tickets/${encodeURIComponent(codigo)}/enlace-consulta/`,
    { method: "POST" },
  );
}
