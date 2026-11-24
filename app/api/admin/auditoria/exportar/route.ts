import { llamarBackend } from "@/lib/backend-servidor";

export async function GET(request: Request) {
  const { search } = new URL(request.url);
  const respuesta = await llamarBackend(`/api/auditoria/exportar/${search}`);

  if (!respuesta.ok) return respuesta;

  return new Response(respuesta.body, {
    status: respuesta.status,
    headers: {
      "Content-Type":
        respuesta.headers.get("Content-Type") ?? "text/csv; charset=utf-8",
      "Content-Disposition":
        respuesta.headers.get("Content-Disposition") ??
        'attachment; filename="auditoria.csv"',
    },
  });
}
