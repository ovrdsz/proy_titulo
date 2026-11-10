import { llamarBackend } from "@/lib/backend-servidor";

export async function PATCH(
  request: Request,
  contexto: { params: Promise<{ codigo: string }> },
) {
  const { codigo } = await contexto.params;
  let cuerpo: unknown;
  try {
    cuerpo = await request.json();
  } catch {
    return Response.json({ error: "json-invalido" }, { status: 400 });
  }
  return llamarBackend(`/api/contratos/${encodeURIComponent(codigo)}/`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(cuerpo),
  });
}
