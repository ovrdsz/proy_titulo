import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";

import { MAX_FOTOS, MAX_TAMANO_FOTO_ORIGINAL } from "@/lib/nuevo-ticket";
import type { ActuacionDTO } from "@/lib/tickets";
import { RegistroActuacion } from "./registro-actuacion";

const fetchMock = vi.fn();
beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
  fetchMock.mockReset();
});

const actuacionCreada: ActuacionDTO = {
  id: 21,
  tipo: "COMENTARIO",
  autor: {
    id: 3,
    nombre: "Carolina Vega",
    rut: null,
    rol: "MUNICIPAL",
    cargo: "INSPECTOR",
    empresa: null,
  },
  texto: "Nota de seguimiento.",
  estado_desde: "",
  estado_hasta: "",
  fecha_creacion: "2026-03-15T10:00:00Z",
  fotos: [],
};

function completar(texto: string) {
  fireEvent.change(screen.getByPlaceholderText(/registrar|responder/i), {
    target: { value: texto },
  });
}

function adjuntar(archivos: File[]) {
  fireEvent.change(screen.getByLabelText("Adjuntar fotografías"), {
    target: { files: archivos },
  });
}

function adjuntarAntecedentes(archivos: File[]) {
  fireEvent.change(screen.getByLabelText("Adjuntar antecedentes"), {
    target: { files: archivos },
  });
}

function marcarRespuesta() {
  fireEvent.click(
    screen.getByLabelText(/Registrar como respuesta de subsanación/i),
  );
}

function enviarRespuesta() {
  fireEvent.click(
    screen.getByRole("button", { name: "Enviar respuesta de subsanación" }),
  );
  fireEvent.click(
    screen.getByRole("button", { name: "Sí, enviar respuesta" }),
  );
}

function archivo(nombre: string, tamano = 1024): File {
  const file = new File(["contenido"], nombre, { type: "image/jpeg" });
  Object.defineProperty(file, "size", { value: tamano });
  return file;
}

describe("RegistroActuacion", () => {
  test("municipal registra un comentario y avisa al confirmar", async () => {
    const onEnviado = vi.fn();
    fetchMock.mockResolvedValue({
      status: 201,
      ok: true,
      json: async () => actuacionCreada,
    });

    render(
      <RegistroActuacion
        codigo="FIS-2026-0147"
        rol="municipal"
        estado="ABIERTO"
        nombre="Carolina Vega"
        onEnviado={onEnviado}
      />,
    );
    completar("Nota de seguimiento.");
    fireEvent.click(
      screen.getByRole("button", { name: /registrar en bitácora/i }),
    );

    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/tickets/FIS-2026-0147/actuaciones");
    const cuerpo = init.body as FormData;
    expect(cuerpo.get("tipo")).toBe("COMENTARIO");
    expect(cuerpo.get("texto")).toBe("Nota de seguimiento.");
    await waitFor(() =>
      expect(onEnviado).toHaveBeenCalledWith(
        expect.objectContaining({
          id: 21,
          tipo: "COMENTARIO",
          texto: "Nota de seguimiento.",
          autor: "Carolina Vega",
        }),
      ),
    );
  });

  test("no avisa al enviar cuando el servidor rechaza", async () => {
    const onEnviado = vi.fn();
    fetchMock.mockResolvedValue({
      status: 400,
      ok: false,
      json: async () => ({ detail: "No se puede responder." }),
    });

    render(
      <RegistroActuacion
        codigo="FIS-2026-0148"
        rol="empresa"
        estado="RESPONDIDO"
        nombre="Patricia Muñoz"
        onEnviado={onEnviado}
      />,
    );
    completar("Intento.");
    fireEvent.click(
      screen.getByRole("button", { name: /registrar comentario/i }),
    );

    expect((await screen.findByRole("alert")).textContent).toContain(
      "No se puede responder.",
    );
    expect(onEnviado).not.toHaveBeenCalled();
  });

  test("la empresa responde tras confirmar la casilla", async () => {
    fetchMock.mockResolvedValue({ status: 201, ok: true, json: async () => ({}) });

    render(
      <RegistroActuacion
        codigo="FIS-2026-0147"
        rol="empresa"
        estado="ABIERTO"
        nombre="Patricia Muñoz"
      />,
    );
    completar("Trabajos ejecutados.");
    marcarRespuesta();
    enviarRespuesta();

    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    expect((fetchMock.mock.calls[0][1].body as FormData).get("tipo")).toBe(
      "RESPUESTA",
    );
    expect(await screen.findByText("Respuesta enviada")).toBeDefined();
  });

  test("cancelar la confirmación no envía la respuesta", () => {
    render(
      <RegistroActuacion
        codigo="FIS-2026-0147"
        rol="empresa"
        estado="ABIERTO"
        nombre="Patricia Muñoz"
      />,
    );
    completar("Trabajos ejecutados.");
    marcarRespuesta();
    fireEvent.click(
      screen.getByRole("button", { name: "Enviar respuesta de subsanación" }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test("la casilla vuelve a desmarcarse después de enviar la respuesta", async () => {
    fetchMock.mockResolvedValue({ status: 201, ok: true, json: async () => ({}) });

    render(
      <RegistroActuacion
        codigo="FIS-2026-0147"
        rol="empresa"
        estado="ABIERTO"
        nombre="Patricia Muñoz"
      />,
    );
    completar("Trabajos ejecutados.");
    marcarRespuesta();
    enviarRespuesta();

    await waitFor(() =>
      expect(
        (screen.getByLabelText(
          /Registrar como respuesta de subsanación/i,
        ) as HTMLInputElement).checked,
      ).toBe(false),
    );
  });

  test("la empresa puede responder un ticket vencido", async () => {
    fetchMock.mockResolvedValue({ status: 201, ok: true, json: async () => ({}) });

    render(
      <RegistroActuacion
        codigo="FIS-2026-0146"
        rol="empresa"
        estado="VENCIDO"
        nombre="Patricia Muñoz"
      />,
    );
    completar("Respuesta tardía.");
    marcarRespuesta();
    enviarRespuesta();

    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    expect((fetchMock.mock.calls[0][1].body as FormData).get("tipo")).toBe(
      "RESPUESTA",
    );
  });

  test("la empresa no puede responder un ticket cerrado", () => {
    render(
      <RegistroActuacion
        codigo="FIS-2026-0147"
        rol="empresa"
        estado="CERRADO"
        nombre="Patricia Muñoz"
      />,
    );

    expect(screen.queryByRole("button", { name: /responder/i })).toBeNull();
  });

  test("el municipal no puede comentar un ticket cerrado", () => {
    render(
      <RegistroActuacion
        codigo="FIS-2026-0147"
        rol="municipal"
        estado="CERRADO"
        nombre="Carolina Vega"
      />,
    );

    expect(
      screen.queryByRole("button", { name: /registrar en bitácora/i }),
    ).toBeNull();
  });

  test("avisa cuando se descartan fotografías por tamaño", async () => {
    render(
      <RegistroActuacion
        codigo="FIS-2026-0147"
        rol="municipal"
        estado="ABIERTO"
        nombre="Carolina Vega"
      />,
    );

    adjuntar([archivo("grande.jpg", MAX_TAMANO_FOTO_ORIGINAL + 1)]);

    await waitFor(() => {
      const aviso = screen.getByRole("status").textContent ?? "";
      expect(aviso).toContain("Se omitió 1 archivo");
      expect(aviso).toContain("superar los 25 MB");
    });
  });

  test("avisa cuando se supera el máximo de fotografías", async () => {
    render(
      <RegistroActuacion
        codigo="FIS-2026-0147"
        rol="municipal"
        estado="ABIERTO"
        nombre="Carolina Vega"
      />,
    );

    adjuntar(
      Array.from({ length: MAX_FOTOS }, (_, indice) => archivo(`foto-${indice}.jpg`)),
    );
    await waitFor(() =>
      expect(screen.getAllByRole("img")).toHaveLength(MAX_FOTOS),
    );
    expect(screen.queryByRole("status")).toBeNull();

    adjuntar([archivo("extra.jpg")]);

    await waitFor(() =>
      expect(screen.getByRole("status").textContent).toContain(
        `máximo de ${MAX_FOTOS} fotografías`,
      ),
    );
  });

  test("muestra el error del backend", async () => {
    fetchMock.mockResolvedValue({
      status: 400,
      ok: false,
      json: async () => ({ detail: "No se puede responder." }),
    });

    render(
      <RegistroActuacion
        codigo="FIS-2026-0148"
        rol="empresa"
        estado="ABIERTO"
        nombre="Patricia Muñoz"
      />,
    );
    completar("Intento.");
    marcarRespuesta();
    enviarRespuesta();

    expect((await screen.findByRole("alert")).textContent).toContain(
      "No se puede responder.",
    );
  });

  test("marca la fotografía rechazada con su nombre y motivo", async () => {
    fetchMock.mockResolvedValue({
      status: 400,
      ok: false,
      json: async () => ({
        fotos: {
          "0": ["Adjunte una imagen válida. El archivo adjunto está dañado."],
        },
      }),
    });

    render(
      <RegistroActuacion
        codigo="FIS-2026-0147"
        rol="municipal"
        estado="ABIERTO"
        nombre="Carolina Vega"
      />,
    );
    adjuntar([archivo("foto-danada.jpg")]);
    await screen.findByRole("img", { name: "foto-danada.jpg" });
    completar("Intento.");
    fireEvent.click(
      screen.getByRole("button", { name: /registrar en bitácora/i }),
    );

    const mensaje = await screen.findByText(/Adjunte una imagen válida/);
    expect(mensaje.textContent).toContain("foto-danada.jpg");
    expect(
      screen
        .getByRole("img", { name: "foto-danada.jpg" })
        .parentElement?.getAttribute("aria-invalid"),
    ).toBe("true");
  });

  test("envía solo con antecedentes, sin texto", async () => {
    fetchMock.mockResolvedValue({ status: 201, ok: true, json: async () => ({}) });

    render(
      <RegistroActuacion
        codigo="FIS-2026-0147"
        rol="municipal"
        estado="ABIERTO"
        nombre="Carolina Vega"
      />,
    );

    adjuntarAntecedentes([
      new File(["pdf"], "informe.pdf", { type: "application/pdf" }),
    ]);
    await screen.findByText("informe.pdf");
    fireEvent.click(
      screen.getByRole("button", { name: /registrar en bitácora/i }),
    );

    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    const cuerpo = fetchMock.mock.calls[0][1].body as FormData;
    expect(cuerpo.get("texto")).toBe("");
    expect((cuerpo.getAll("adjuntos")[0] as File).name).toBe("informe.pdf");
  });

  test("rechaza en el navegador un antecedente con formato no permitido", async () => {
    render(
      <RegistroActuacion
        codigo="FIS-2026-0147"
        rol="municipal"
        estado="ABIERTO"
        nombre="Carolina Vega"
      />,
    );

    adjuntarAntecedentes([
      new File(["binario"], "script.exe", {
        type: "application/octet-stream",
      }),
    ]);

    expect((await screen.findByRole("status")).textContent).toContain(
      "no es un formato permitido",
    );
    expect(screen.queryByLabelText("Quitar script.exe")).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test("el supervisor registra un comentario por defecto", async () => {
    fetchMock.mockResolvedValue({ status: 201, ok: true, json: async () => ({}) });

    render(
      <RegistroActuacion
        codigo="FIS-2026-0147"
        rol="empresa"
        estado="ABIERTO"
        nombre="Patricia Muñoz"
      />,
    );
    completar("Avance parcial de los trabajos.");
    fireEvent.click(
      screen.getByRole("button", { name: /registrar comentario/i }),
    );

    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    expect((fetchMock.mock.calls[0][1].body as FormData).get("tipo")).toBe(
      "COMENTARIO",
    );
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  test("en estado respondido solo permite comentar", async () => {
    fetchMock.mockResolvedValue({ status: 201, ok: true, json: async () => ({}) });

    render(
      <RegistroActuacion
        codigo="FIS-2026-0147"
        rol="empresa"
        estado="RESPONDIDO"
        nombre="Patricia Muñoz"
      />,
    );
    expect(
      screen.queryByLabelText(/Registrar como respuesta de subsanación/i),
    ).toBeNull();
    completar("Antecedente complementario.");
    fireEvent.click(
      screen.getByRole("button", { name: /registrar comentario/i }),
    );

    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    expect((fetchMock.mock.calls[0][1].body as FormData).get("tipo")).toBe(
      "COMENTARIO",
    );
  });

  test("no permite registrar actuaciones cuando el ticket está subsanado conforme", () => {
    for (const rol of ["empresa", "municipal"] as const) {
      const { unmount } = render(
        <RegistroActuacion
          codigo="FIS-2026-0147"
          rol={rol}
          estado="SUBSANADO_CONFORME"
          nombre={rol === "empresa" ? "Patricia Muñoz" : "Carolina Vega"}
        />,
      );

      expect(
        screen.queryByRole("button", { name: /registrar en bitácora/i }),
      ).toBeNull();
      unmount();
    }
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test("sin facultad no muestra el formulario", () => {
    render(
      <RegistroActuacion
        codigo="FIS-2026-0147"
        rol="municipal"
        estado="ABIERTO"
        nombre="Otro Inspector"
        puedeRegistrar={false}
      />,
    );

    expect(
      screen.queryByRole("button", { name: /registrar en bitácora/i }),
    ).toBeNull();
  });

  test("un error interno muestra la referencia", async () => {
    fetchMock.mockResolvedValue({
      status: 500,
      ok: false,
      json: async () => ({ error: "error-interno", referencia: "a1b2c3d4" }),
    });

    render(
      <RegistroActuacion
        codigo="FIS-2026-0147"
        rol="municipal"
        estado="ABIERTO"
        nombre="Carolina Vega"
      />,
    );
    completar("Intento.");
    fireEvent.click(
      screen.getByRole("button", { name: /registrar en bitácora/i }),
    );

    expect((await screen.findByRole("alert")).textContent).toContain(
      "Referencia: a1b2c3d4.",
    );
  });
});
