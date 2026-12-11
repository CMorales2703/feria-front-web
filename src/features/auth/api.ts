import { apiFetch, postJson, putJson } from "../../shared/api/client";
import type { Idioma } from "../../shared/i18n/textos";

// Los permisos existen en la API (src/shared/permisos.ts). Acá solo se usan
// para mostrar u ocultar menús y pantallas: la API los vuelve a verificar
// en cada request, así que esconder un botón nunca es la seguridad real.
export type Permiso =
  | "usuarios.ver"
  | "usuarios.editar"
  | "usuarios.restablecer"
  | "usuarios.gestionar"
  | "roles.gestionar"
  | "auditoria.ver"
  | "configuracion.gestionar"
  | "comunidades.ver"
  | "comunidades.gestionar"
  | "emprendimientos.ver"
  | "emprendimientos.gestionar"
  | "emprendimientos.datos_pago"
  | "productos.ver"
  | "productos.gestionar"
  | "productos.fiscalizar"
  | "stock.ver"
  | "stock.ingresar"
  | "stock.anular"
  | "ventas.ver"
  | "ventas.crear"
  | "ventas.anular"
  | "retiros.ver"
  | "retiros.crear"
  | "retiros.anular"
  | "saldos.ver"
  | "turnos.anotarse"
  | "turnos.gestionar"
  | "reportes.ver"
  | "historias.cargar"
  | "historias.gestionar";

// Qué datos ve el rol: toda la feria (Admin, Coordinador), sus comunidades (Lonco) o lo propio (Usuario).
export type Alcance = "todo" | "comunidades" | "propio";

export type Usuario = {
  id: number;
  usuario: string;
  nombre: string;
  rol: { clave: string; nombre: string; alcance: Alcance };
  emprendimiento: { id: number; codigo: string; nombre: string } | null;
  // Comunidades a cargo (Lonco) o la del propio emprendimiento.
  comunidades: { id: number; nomenclatura: string; nombre: string }[];
  debeCambiarPassword: boolean;
  // Idioma guardado en el perfil; null si nunca eligió.
  idioma: Idioma | null;
};

export type Sesion = { usuario: Usuario; permisos: Permiso[]; expiraEn: string };

export const authApi = {
  login: (usuario: string, password: string) => postJson<void>("/auth/login", { usuario, password }),
  me: () => apiFetch<Sesion>("/auth/me"),
  refresh: () => postJson<Sesion>("/auth/refresh"),
  logout: () => postJson<void>("/auth/logout"),
  logoutTodas: () => postJson<void>("/auth/logout-todas"),
  guardarIdioma: (idioma: Idioma) => putJson<void>("/auth/idioma", { idioma }),
  cambiarPassword: (actual: string, nueva: string) => postJson<void>("/auth/password", { actual, nueva }),
};
