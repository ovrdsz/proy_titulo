import { llamarBackend } from "@/lib/backend-servidor";

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string; archivoId: string }> },
) {
  const { id, archivoId } = await params;
  return llamarBackend(
    `/api/borradores/${encodeURIComponent(id)}/adjuntos/${encodeURIComponent(archivoId)}/`,
    { method: "DELETE" },
  );
}
