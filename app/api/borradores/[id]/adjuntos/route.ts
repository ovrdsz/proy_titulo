import { llamarBackend } from "@/lib/backend-servidor";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return Response.json({ error: "multipart-invalido" }, { status: 400 });
  }

  return llamarBackend(`/api/borradores/${encodeURIComponent(id)}/adjuntos/`, {
    method: "POST",
    body: formData,
  });
}
