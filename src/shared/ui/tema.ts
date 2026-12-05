import { useEffect, useState } from "react";

// Modo claro u oscuro. Por defecto sigue al sistema (prefers-color-scheme).
// Si alguien lo cambia a mano, queda guardado en este navegador y se marca en
// <html data-theme="...">, que es lo que lee styles.css.
export type Tema = "light" | "dark";
const CLAVE = "feria.tema";

const delSistema = (): Tema => (window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light");

export function temaGuardado(): Tema | null {
  try {
    const v = localStorage.getItem(CLAVE);
    return v === "light" || v === "dark" ? v : null;
  } catch {
    return null; // modo privado o almacenamiento bloqueado
  }
}

export function useTema() {
  const [tema, setTema] = useState<Tema>(() => temaGuardado() ?? delSistema());
  const [elegido, setElegido] = useState(() => temaGuardado() != null);

  useEffect(() => {
    if (elegido) document.documentElement.dataset.theme = tema;
    // La barra del navegador (y la ventana de la app instalada) toma este color.
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", tema === "dark" ? "#292524" : "#2f6f4f");
  }, [tema, elegido]);

  // Si nadie eligió a mano, acompaña los cambios del sistema (p. ej. de noche).
  useEffect(() => {
    if (elegido) return;
    const mq = window.matchMedia?.("(prefers-color-scheme: dark)");
    const alCambiar = () => setTema(mq.matches ? "dark" : "light");
    mq?.addEventListener("change", alCambiar);
    return () => mq?.removeEventListener("change", alCambiar);
  }, [elegido]);

  const alternar = () => {
    const nuevo: Tema = tema === "dark" ? "light" : "dark";
    try {
      localStorage.setItem(CLAVE, nuevo);
    } catch {
      // sin almacenamiento: vale para esta sesión
    }
    setElegido(true);
    setTema(nuevo);
  };

  return { tema, alternar };
}
