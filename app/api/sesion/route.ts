import { llamarBackend } from "@/lib/backend-servidor";

export async function GET() {
  const respuesta = await llamarBackend("/api/auth/me/");

  if (respuesta.ok) return Response.json({ ok: true });

  const cuerpo = (await respuesta.json().catch(() => null)) as {
    error?: string;
  } | null;
  return Response.json(
    { error: cuerpo?.error ?? "sesion-expirada" },
    { status: respuesta.status },
  );
}
