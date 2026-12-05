// Cálculos del aviso de sesión por vencer, separados del componente para poder testearlos.

export const AVISO_SEGUNDOS = 5 * 60; // el modal aparece 5 minutos antes

export const segundosRestantes = (expiraEn: string, ahora: number = Date.now()) =>
  Math.max(0, Math.floor((Date.parse(expiraEn) - ahora) / 1000));

export const debeAvisar = (restantes: number) => restantes <= AVISO_SEGUNDOS;

// 299 → "4:59"
export const formatoCuenta = (segundos: number) =>
  `${Math.floor(segundos / 60)}:${String(segundos % 60).padStart(2, "0")}`;
