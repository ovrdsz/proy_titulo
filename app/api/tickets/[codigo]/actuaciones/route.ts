import { llamarBackend } from "@/lib/backend-servidor";
import { obtenerBitacora } from "@/lib/tickets-servidor";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ codigo: string }> },
) {
  const { codigo } = await params;

  try {
    const bitacora = await obtenerBitacora(codigo);
    if (!bitacora) {
      return Response.json({ error: "ticket-no-encontrado" }, { status: 404 });
    }
    return Response.json({
      actuaciones: bitacora.actuaciones,
      estado: bitacora.estado,
    });
  } catch {
    return Response.json({ error: "backend-no-disponible" }, { status: 502 });
  }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ codigo: string }> },
) {
  const { codigo } = await params;

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return Response.json({ error: "multipart-invalido" }, { status: 400 });
  }

  return llamarBackend(
    `/api/tickets/${encodeURIComponent(codigo)}/actuaciones/`,
    { method: "POST", body: formData },
  );
}
