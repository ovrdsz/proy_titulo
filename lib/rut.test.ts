import { describe, expect, test } from "vitest";
import { formatearRut, validarRut } from "./rut";

describe("formatearRut", () => {
  test("agrega puntos y guión mientras se escribe", () => {
    expect(formatearRut("1")).toBe("1");
    expect(formatearRut("123")).toBe("12-3");
    expect(formatearRut("1234567")).toBe("123.456-7");
    expect(formatearRut("76123456k")).toBe("76.123.456-K");
  });

  test("ignora caracteres ajenos al RUT y limita el largo", () => {
    expect(formatearRut("76.123.456-7")).toBe("76.123.456-7");
    expect(formatearRut("76 123 456 7")).toBe("76.123.456-7");
    expect(formatearRut("abcdef")).toBe("");
    expect(formatearRut("123456789")).toBe("12.345.678-9");
  });
});

describe("validarRut", () => {
  test("acepta un dígito verificador correcto, incluida la K", () => {
    expect(validarRut("76.123.456-0")).toBe(true);
    expect(validarRut("9.876.543-3")).toBe(true);
    expect(validarRut("8.765.432-K")).toBe(true);
    expect(validarRut("8.765.432-k")).toBe(true);
  });

  test("rechaza un dígito verificador incorrecto", () => {
    expect(validarRut("76.123.456-7")).toBe(false);
    expect(validarRut("12.345.678-0")).toBe(false);
  });

  test("rechaza RUT con dígitos repetidos y valores vacíos", () => {
    expect(validarRut("11.111.111-1")).toBe(false);
    expect(validarRut("")).toBe(false);
    expect(validarRut("1")).toBe(false);
  });
});
