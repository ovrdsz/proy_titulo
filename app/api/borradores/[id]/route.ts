import { llamarBackend } from "@/lib/backend-servidor";

function ruta(id: string) {
  return `/api/borradores/${encodeURIComponent(id)}/`;
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  return llamarBackend(ruta(id));
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  return llamarBackend(ruta(id), {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: await request.text(),
  });
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  return llamarBackend(ruta(id), { method: "DELETE" });
}
