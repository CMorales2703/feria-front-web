import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { IDIOMAS, es, type Clave, type Idioma } from "./textos";

export type { Clave, Idioma };

const CLAVE_GUARDADA = "feria-idioma";

export function traducir(idioma: Idioma, clave: Clave, vars?: Record<string, string | number>) {
  const texto = IDIOMAS[idioma][clave] ?? es[clave];
  return vars ? texto.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m)) : texto;
}

const leerGuardado = (): Idioma => {
  try {
    const v = localStorage.getItem(CLAVE_GUARDADA);
    return v && v in IDIOMAS ? (v as Idioma) : "es";
  } catch {
    return "es";
  }
};

type Ctx = { idioma: Idioma; setIdioma: (i: Idioma) => void; t: (clave: Clave, vars?: Record<string, string | number>) => string };

const IdiomaContext = createContext<Ctx>({ idioma: "es", setIdioma: () => {}, t: (c, v) => traducir("es", c, v) });

// El idioma elegido se guarda en el navegador (no es un dato sensible).
export function IdiomaProvider({ children }: { children: ReactNode }) {
  const [idioma, setIdiomaEstado] = useState<Idioma>(leerGuardado);
  useEffect(() => {
    document.documentElement.lang = idioma;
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
  return <IdiomaContext.Provider value={{ idioma, setIdioma, t }}>{children}</IdiomaContext.Provider>;
}

export const useT = () => useContext(IdiomaContext);
