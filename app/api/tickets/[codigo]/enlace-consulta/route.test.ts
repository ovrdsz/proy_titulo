import { beforeEach, describe, expect, test, vi } from "vitest";

const llamarBackend = vi.hoisted(() => vi.fn());
vi.mock("@/lib/backend-servidor", () => ({ llamarBackend }));

import { POST } from "./route";

const params = Promise.resolve({ codigo: "FIS-2026-0147" });

beforeEach(() => llamarBackend.mockReset());

describe("POST /api/tickets/[codigo]/enlace-consulta", () => {
  test("solicita el token al backend", async () => {
    llamarBackend.mockResolvedValue({ status: 200 } as Response);

    await POST(new Request("http://localhost"), { params });

    expect(llamarBackend).toHaveBeenCalledWith(
      "/api/tickets/FIS-2026-0147/enlace-consulta/",
      { method: "POST" },
    );
  });
});
