import { describe, expect, it } from "vitest";
import { debeAvisar, formatoCuenta, segundosRestantes } from "./sesion";

describe("aviso de sesión por vencer", () => {
  it("calcula los segundos que faltan, sin bajar de 0", () => {
    const ahora = Date.parse("2026-11-18T12:00:00Z");
    expect(segundosRestantes("2026-11-18T12:04:59Z", ahora)).toBe(299);
    expect(segundosRestantes("2026-11-18T11:00:00Z", ahora)).toBe(0);
  });

  it("avisa recién en los últimos 5 minutos", () => {
    expect(debeAvisar(301)).toBe(false);
    expect(debeAvisar(300)).toBe(true);
  });

  it("formatea la cuenta regresiva", () => {
    expect(formatoCuenta(299)).toBe("4:59");
    expect(formatoCuenta(60)).toBe("1:00");
    expect(formatoCuenta(5)).toBe("0:05");
  });
});
