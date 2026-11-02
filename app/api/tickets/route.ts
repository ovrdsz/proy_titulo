import { llamarBackend } from "@/lib/backend-servidor";

export async function POST(request: Request) {
  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return Response.json({ error: "multipart-invalido" }, { status: 400 });
  }

  return llamarBackend("/api/tickets/", { method: "POST", body: formData });
}
