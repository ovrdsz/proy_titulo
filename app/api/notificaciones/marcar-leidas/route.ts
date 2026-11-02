import { llamarBackend } from "@/lib/backend-servidor";

export async function POST(request: Request) {
  let cuerpo: unknown = {};
  try {
    cuerpo = await request.json();
  } catch {
    cuerpo = {};
  }

  return llamarBackend("/api/notificaciones/marcar-leidas/", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(cuerpo ?? {}),
  });
}
