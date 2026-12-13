import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { IDIOMAS, es, type Clave, type Idioma } from "./textos";
import { ApiError } from "../api/client";

export type { Clave, Idioma };

const CLAVE_GUARDADA = "feria-idioma";

export function traducir(idioma: Idioma, clave: Clave, vars?: Record<string, string | number>) {
  const texto = IDIOMAS[idioma][clave] ?? es[clave];
  return vars ? texto.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m)) : texto;
}

// Idioma por defecto cuando no hay nada guardado y el dispositivo no está en
// un idioma que tengamos.
export const IDIOMA_POR_DEFECTO: Idioma = "es";

const esIdioma = (v: string | null | undefined): v is Idioma => !!v && Object.hasOwn(IDIOMAS, v);

// Con qué idioma arranca la app, antes de saber quién es el usuario:
//   1) el último que se usó en este dispositivo (localStorage),
//   2) el idioma del dispositivo, si es uno que tenemos (es-AR → es),
//   3) español.
// Al iniciar sesión manda el idioma guardado en el perfil (ver AuthProvider).
export function idiomaInicial(guardado: string | null, delDispositivo: readonly string[]): Idioma {
  if (esIdioma(guardado)) return guardado;
  for (const tag of delDispositivo) {
    const base = tag.toLowerCase().split("-")[0];
    if (esIdioma(base)) return base;
  }
  return IDIOMA_POR_DEFECTO;
}

const leerGuardado = (): Idioma => {
  let guardado: string | null = null;
  try {
    guardado = localStorage.getItem(CLAVE_GUARDADA);
  } catch {
    /* sin acceso a localStorage */
  }
  const dispositivo = typeof navigator === "undefined" ? [] : navigator.languages?.length ? navigator.languages : [navigator.language];
  return idiomaInicial(guardado, dispositivo);
};

// Formato de fechas y números: siempre el de Argentina, también en inglés,
// para que precios y fechas se lean igual que en la feria.
export const LOCALES: Record<Idioma, string> = { es: "es-AR", en: "es-AR" };

type Ctx = { idioma: Idioma; locale: string; setIdioma: (i: Idioma) => void; t: (clave: Clave, vars?: Record<string, string | number>) => string };

// Mensaje de un error para mostrar: si la API mandó un código que tenemos
// traducido, en el idioma elegido; si no, el mensaje de la API (en castellano);
// si ni siquiera hubo respuesta, el texto de respaldo.
export function mensajeDeError(
  t: Ctx["t"],
  error: unknown,
  respaldo: Clave = "error.sinConexion",
): string {
  if (error instanceof ApiError) {
    const clave = `apiError.${error.code}` as Clave;
    // Algunos errores traen datos (ej. minutos de bloqueo): esos van tal cual.
    return Object.hasOwn(es, clave) ? t(clave) : error.message;
  }
  return t(respaldo);
}

// Texto de una clave armada con un dato (rol, acción de auditoría…): si la
// clave existe se traduce; si no (ej. un rol creado desde la web), va el dato.
export function textoOpcional(t: Ctx["t"], clave: string, respaldo: string): string {
  return Object.hasOwn(es, clave) ? t(clave as Clave) : respaldo;
}

export const nombreRol = (t: Ctx["t"], rol: { clave: string; nombre: string }) => textoOpcional(t, `rol.${rol.clave}`, rol.nombre);

const IdiomaContext = createContext<Ctx>({ idioma: IDIOMA_POR_DEFECTO, locale: LOCALES[IDIOMA_POR_DEFECTO], setIdioma: () => {}, t: (c, v) => traducir(IDIOMA_POR_DEFECTO, c, v) });

// El idioma elegido se guarda en el navegador (no es un dato sensible) y,
// con sesión, también en el perfil del usuario.
export function IdiomaProvider({ children }: { children: ReactNode }) {
  const [idioma, setIdiomaEstado] = useState<Idioma>(leerGuardado);
  useEffect(() => {
    document.documentElement.lang = idioma;
    document.title = traducir(idioma, "app.titulo");
  }, [idioma]);
  const setIdioma = useCallback((i: Idioma) => {
    setIdiomaEstado(i);
    try {
      localStorage.setItem(CLAVE_GUARDADA, i);
    } catch {
      /* modo privado: queda solo en memoria */
    }
  }, []);
  const t = useCallback((clave: Clave, vars?: Record<string, string | number>) => traducir(idioma, clave, vars), [idioma]);
  return <IdiomaContext.Provider value={{ idioma, locale: LOCALES[idioma], setIdioma, t }}>{children}</IdiomaContext.Provider>;
}

export const useT = () => useContext(IdiomaContext);
