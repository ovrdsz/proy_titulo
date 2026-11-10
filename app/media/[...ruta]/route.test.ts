import { afterEach, beforeEach, expect, test, vi } from "vitest";

const llamarBackend = vi.hoisted(() => vi.fn());
vi.mock("@/lib/backend-servidor", () => ({ llamarBackend }));
import { GET } from "./route";

const fetchMock = vi.fn();
const contexto = { params: Promise.resolve({ ruta: ["adjuntos_tickets", "foto 1.png"] }) };

beforeEach(() => {
  llamarBackend.mockReset();
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => vi.unstubAllGlobals());

test("usa la sesión para los archivos privados y conserva el rechazo del backend", async () => {
  llamarBackend.mockResolvedValue(new Response(null, { status: 404 }));
  const respuesta = await GET(new Request("http://localhost/media/adjuntos_tickets/foto%201.png"), contexto);
  expect(llamarBackend).toHaveBeenCalledWith("/media/adjuntos_tickets/foto%201.png");
  expect(fetchMock).not.toHaveBeenCalled();
  expect(respuesta.status).toBe(404);
  expect(respuesta.headers.get("Cache-Control")).toBe("private, no-store");
});

test("transmite el archivo autorizado sin almacenarlo en caché compartida", async () => {
  llamarBackend.mockResolvedValue(new Response("imagen", { headers: { "Content-Type": "image/png" } }));
  const respuesta = await GET(new Request("http://localhost/media/adjuntos_tickets/foto%201.png"), contexto);
  expect(respuesta.status).toBe(200);
  expect(respuesta.headers.get("Content-Type")).toBe("image/png");
  expect(await respuesta.text()).toBe("imagen");
});

test("el backend valida las firmas públicas sin exigir una sesión municipal", async () => {
  fetchMock.mockResolvedValue(new Response(null, { status: 404 }));
  const respuesta = await GET(new Request("http://localhost/media/adjuntos_tickets/foto.png?acceso=firma-invalida"), contexto);
  expect(llamarBackend).not.toHaveBeenCalled();
  expect(fetchMock.mock.calls[0][0]).toContain("/media/adjuntos_tickets/foto%201.png?acceso=firma-invalida");
  expect(respuesta.status).toBe(404);
});

test("informa indisponibilidad al fallar la descarga pública", async () => {
  fetchMock.mockRejectedValue(new Error("Sin conexión"));
  const respuesta = await GET(new Request("http://localhost/media/adjuntos_tickets/foto.png?acceso=firma"), contexto);
  expect(respuesta.status).toBe(502);
});
