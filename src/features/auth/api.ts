import { apiFetch, postJson } from "../../shared/api/client";

// Los permisos existen en la API (src/shared/permisos.ts). Acá solo se usan
// para mostrar u ocultar menús y pantallas: la API los vuelve a verificar
// en cada request, así que esconder un botón nunca es la seguridad real.
export type Permiso =
  | "usuarios.gestionar"
  | "roles.gestionar"
  | "auditoria.ver"
  | "configuracion.gestionar"
  | "emprendimientos.ver"
  | "emprendimientos.gestionar"
  | "emprendimientos.datos_pago"
  | "productos.ver"
  | "productos.gestionar"
  | "stock.ver"
  | "stock.ingresar"
  | "stock.anular"
  | "ventas.ver"
  | "ventas.crear"
  | "ventas.anular"
  | "retiros.ver"
  | "retiros.crear"
  | "retiros.anular"
  | "saldos.ver";

export type Usuario = {
  id: number;
  usuario: string;
  nombre: string;
  rol: { clave: string; nombre: string };
  emprendimiento: { id: number; codigo: string; nombre: string } | null;
  debeCambiarPassword: boolean;
};

export type Sesion = { usuario: Usuario; permisos: Permiso[]; expiraEn: string };

export const authApi = {
  login: (usuario: string, password: string) => postJson<void>("/auth/login", { usuario, password }),
  me: () => apiFetch<Sesion>("/auth/me"),
  refresh: () => postJson<Sesion>("/auth/refresh"),
  logout: () => postJson<void>("/auth/logout"),
  logoutTodas: () => postJson<void>("/auth/logout-todas"),
  cambiarPassword: (actual: string, nueva: string) => postJson<void>("/auth/password", { actual, nueva }),
};
