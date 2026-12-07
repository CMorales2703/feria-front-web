import { describe, expect, it } from "vitest";
import { traducir } from "./index";
import { arn, es } from "./textos";

describe("i18n", () => {
  it("reemplaza variables y cae al español si falta la clave", () => {
    expect(traducir("es", "perfil.hola", { nombre: "Ana" })).toBe("Hola, Ana");
    expect(traducir("arn", "perfil.hola", { nombre: "Ana" })).toBe("Hi, Ana");
  });

  it("el mapudungun no tiene claves que no existan en español", () => {
    for (const k of Object.keys(arn)) expect(k in es).toBe(true);
  });
});
