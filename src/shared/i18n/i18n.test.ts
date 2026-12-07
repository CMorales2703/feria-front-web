import { describe, expect, it } from "vitest";
import { ApiError } from "../api/client";
import { idiomaInicial, mensajeDeError, traducir } from "./index";
import { arn, es, IDIOMAS } from "./textos";

describe("i18n", () => {
  it("reemplaza variables y cae al español si falta la clave", () => {
    expect(traducir("es", "perfil.hola", { nombre: "Ana" })).toBe("Hola, Ana");
    expect(traducir("arn", "perfil.hola", { nombre: "Ana" })).toBe("Hi, Ana");
  });

  it("el mapudungun no tiene claves que no existan en español, y las tiene todas", () => {
    for (const k of Object.keys(arn)) expect(k in es).toBe(true);
    expect(Object.keys(es).filter((k) => !(k in arn))).toEqual([]);
  });

  it("el mapudungun va primero en el selector", () => {
    expect(Object.keys(IDIOMAS)[0]).toBe("arn");
  });
});

describe("idioma inicial", () => {
  it("usa primero el guardado en el dispositivo", () => {
    expect(idiomaInicial("es", ["en-US"])).toBe("es");
    expect(idiomaInicial("arn", ["es-AR"])).toBe("arn");
  });

  it("si no hay nada guardado, el del dispositivo si lo tenemos", () => {
    expect(idiomaInicial(null, ["es-AR", "en"])).toBe("es");
    expect(idiomaInicial(null, ["en-US", "es"])).toBe("es");
    expect(idiomaInicial(null, ["arn-CL"])).toBe("arn");
  });

  it("si no, mapudungun", () => {
    expect(idiomaInicial(null, ["en-US", "pt-BR"])).toBe("arn");
    expect(idiomaInicial("fr", [])).toBe("arn");
  });
});

describe("errores de la API", () => {
  const t = (clave: Parameters<typeof traducir>[1]) => traducir("arn", clave);
  it("traduce los códigos conocidos y deja el resto como vino", () => {
    expect(mensajeDeError(t, new ApiError(403, "forbidden", "No tenés permiso para esto"))).toBe("You are not allowed to do this");
    expect(mensajeDeError(t, new ApiError(429, "usuario_bloqueado", "Probá en 3 min."))).toBe("Probá en 3 min.");
    expect(mensajeDeError(t, new TypeError("fetch"))).toBe("Could not reach the server");
  });
});
