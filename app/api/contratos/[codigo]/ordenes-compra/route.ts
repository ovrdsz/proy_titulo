import { llamarBackend } from "@/lib/backend-servidor";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ codigo: string }> },
) {
  const { codigo } = await params;

  let cuerpo: unknown;
  try {
    cuerpo = await request.json();
  } catch {
    return Response.json({ error: "json-invalido" }, { status: 400 });
  }

  return llamarBackend(
    `/api/contratos/${encodeURIComponent(codigo)}/ordenes-compra/`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(cuerpo),
    },
  );
}
