import { llamarBackend } from "@/lib/backend-servidor";

export async function GET(
  request: Request,
  contexto: { params: Promise<{ ruta: string[] }> },
) {
  const { ruta } = await contexto.params;
  const acceso = new URL(request.url).searchParams.get("acceso");
  const destino = `/media/${ruta.map(encodeURIComponent).join("/")}`;
  let respuesta: Response;
  if (acceso) {
    const backend = process.env.BACKEND_URL ?? "http://127.0.0.1:8000";
    try {
      respuesta = await fetch(`${backend}${destino}?${new URLSearchParams({ acceso })}`, {
        cache: "no-store",
      });
    } catch {
      return new Response(null, { status: 502 });
    }
  } else {
    respuesta = await llamarBackend(destino);
  }
  const headers = new Headers();
  for (const clave of ["Content-Type", "Content-Disposition", "X-Content-Type-Options"]) {
    const valor = respuesta.headers.get(clave);
    if (valor) headers.set(clave, valor);
  }
  headers.set("Cache-Control", "private, no-store");
  return new Response(respuesta.body, { status: respuesta.status, headers });
}
