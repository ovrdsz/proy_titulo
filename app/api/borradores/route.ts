import { llamarBackend } from "@/lib/backend-servidor";

export async function GET() {
  return llamarBackend("/api/borradores/");
}

export async function POST(request: Request) {
  return llamarBackend("/api/borradores/", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: await request.text(),
  });
}
