import { render, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";

import { RegistrarVistaTicket } from "./registrar-vista-ticket";

const fetchMock = vi.fn();

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
  fetchMock.mockReset();
  fetchMock.mockResolvedValue({ ok: true });
});

describe("RegistrarVistaTicket", () => {
  test("avisa una sola vez al abrir el ticket", async () => {
    const { rerender } = render(
      <RegistrarVistaTicket codigo="FIS-2026-0001" />,
    );

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/tickets/FIS-2026-0001/visto",
      { method: "POST" },
    );

    rerender(<RegistrarVistaTicket codigo="FIS-2026-0001" />);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
