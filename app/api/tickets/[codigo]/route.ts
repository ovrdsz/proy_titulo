import { llamarBackend } from "@/lib/backend-servidor";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ codigo: string }> },
) {
  const { codigo } = await params;

  return llamarBackend(
    `/api/tickets/${encodeURIComponent(codigo)}/`,
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: await request.text(),
    },
  );
}
