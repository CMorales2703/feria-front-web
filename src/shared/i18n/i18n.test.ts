import { describe, expect, it } from "vitest";
import { ApiError } from "../api/client";
import { idiomaInicial, mensajeDeError, traducir } from "./index";
import { en, es, IDIOMAS } from "./textos";

describe("i18n", () => {
  it("reemplaza variables y cae al español si falta la clave", () => {
    expect(traducir("es", "perfil.hola", { nombre: "Ana" })).toBe("Hola, Ana");
    expect(traducir("en", "perfil.hola", { nombre: "Ana" })).toBe("Hi, Ana");
  });

  it("el inglés no tiene claves que no existan en español, y las tiene todas", () => {
    for (const k of Object.keys(en)) expect(k in es).toBe(true);
    expect(Object.keys(es).filter((k) => !(k in en))).toEqual([]);
  });

  it("el selector ofrece Español primero e Inglés (no hay mapudungun por ahora)", () => {
    expect(Object.keys(IDIOMAS)).toEqual(["es", "en"]);
    expect(traducir("en", "idioma.nombre")).toBe("English");
  });
});

describe("idioma inicial", () => {
  it("usa primero el guardado en el dispositivo", () => {
    expect(idiomaInicial("es", ["en-US"])).toBe("es");
    expect(idiomaInicial("en", ["es-AR"])).toBe("en");
  });

  it("si no hay nada guardado, el del dispositivo si lo tenemos", () => {
    expect(idiomaInicial(null, ["es-AR", "en"])).toBe("es");
    expect(idiomaInicial(null, ["en-US", "es"])).toBe("en");
  });

  it("si no, español (también si quedó guardado el viejo \"arn\")", () => {
    expect(idiomaInicial(null, ["pt-BR"])).toBe("es");
    expect(idiomaInicial("fr", [])).toBe("es");
    expect(idiomaInicial("arn", ["pt-BR"])).toBe("es");
  });
});

describe("errores de la API", () => {
  const t = (clave: Parameters<typeof traducir>[1]) => traducir("en", clave);
  it("traduce los códigos conocidos y deja el resto como vino", () => {
    expect(mensajeDeError(t, new ApiError(403, "forbidden", "No tenés permiso para esto"))).toBe("You are not allowed to do this");
    expect(mensajeDeError(t, new ApiError(429, "usuario_bloqueado", "Probá en 3 min."))).toBe("Probá en 3 min.");
    expect(mensajeDeError(t, new TypeError("fetch"))).toBe("Could not reach the server");
  });
});
