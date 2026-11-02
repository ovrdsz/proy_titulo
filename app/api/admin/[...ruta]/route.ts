import { llamarBackend } from "@/lib/backend-servidor";

const RECURSOS = new Set([
  "areas",
  "prioridades",
  "feriados",
  "destinatarios",
  "usuarios",
  "empresas",
]);

const SOLO_ADMIN = new Set(["usuarios", "empresas"]);

async function reenviar(
  request: Request,
  contexto: { params: Promise<{ ruta: string[] }> },
) {
  const { ruta } = await contexto.params;
  const [recurso, ...resto] = ruta ?? [];

  if (!recurso || !RECURSOS.has(recurso)) {
    return Response.json({ error: "ruta-invalida" }, { status: 404 });
  }

  const base = SOLO_ADMIN.has(recurso)
    ? "/api/configuracion/admin"
    : "/api/configuracion";
  const destino = `${base}/${[recurso, ...resto]
    .map(encodeURIComponent)
    .join("/")}/`;

  return llamarBackend(destino, {
    method: request.method,
    headers: { "Content-Type": "application/json" },
    body: await request.text(),
  });
}

export async function POST(
  request: Request,
  contexto: { params: Promise<{ ruta: string[] }> },
) {
  return reenviar(request, contexto);
}

export async function PATCH(
  request: Request,
  contexto: { params: Promise<{ ruta: string[] }> },
) {
  return reenviar(request, contexto);
}

export async function DELETE(
  request: Request,
  contexto: { params: Promise<{ ruta: string[] }> },
) {
  return reenviar(request, contexto);
}
