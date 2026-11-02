import { llamarBackend } from "@/lib/backend-servidor";

export async function GET() {
  return llamarBackend("/api/configuracion/");
}

export async function PATCH(request: Request) {
  let cuerpo: unknown;
  try {
    cuerpo = await request.json();
  } catch {
    return Response.json({ error: "json-invalido" }, { status: 400 });
  }

  return llamarBackend("/api/configuracion/", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(cuerpo),
  });
}
