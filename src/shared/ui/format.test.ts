import { describe, expect, it } from "vitest";
import { centavosAInput, formatCentavos, pesosACentavos } from "./format";

describe("formatCentavos", () => {
  it("convierte centavos a pesos con formato argentino", () => {
    // \u00a0 es el espacio duro que usa Intl entre el signo y el número.
    expect(formatCentavos(1890000).replace(/\u00a0/g, " ")).toBe("$ 18.900,00");
  });
});

describe("pesosACentavos", () => {
  it.each([
    ["18.900", 1890000],
    ["18900,50", 1890050],
    ["$ 1.890,5", 189050],
    ["18900.5", 1890050],
    ["", null],
    ["abc", null],
  ])("%s → %s", (texto, esperado) => expect(pesosACentavos(texto)).toBe(esperado));

  it("ida y vuelta con centavosAInput", () => {
    expect(centavosAInput(1890050)).toBe("18900,50");
    expect(centavosAInput(1890000)).toBe("18900");
    expect(pesosACentavos(centavosAInput(1890050))).toBe(1890050);
    expect(centavosAInput(null)).toBe("");
  });
});
