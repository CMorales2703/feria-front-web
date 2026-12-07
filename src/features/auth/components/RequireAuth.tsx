import { Navigate, Outlet, useLocation } from "react-router";
import type { Permiso } from "../api";
import { useAuth } from "../AuthProvider";
import { useT } from "../../../shared/i18n";

// Middleware de rutas del front. Frena la navegación forzada por URL: si alguien
// escribe /usuarios sin el permiso, ve "sin acceso" en vez de la pantalla.
// Ojo: esto es comodidad, no seguridad. Aunque se saltee (editando el JS), la
// API rechaza con 403 cada pedido que el usuario no tenga permitido.
export function RequireAuth() {
  const { estado } = useAuth();
  const location = useLocation();

  if (estado.tipo === "cargando") return <Cargando />;
  if (estado.tipo === "anonimo") {
    return <Navigate to="/login" replace state={{ desde: location.pathname, motivo: estado.motivo }} />;
  }
  // Con contraseña temporal, lo único que puede hacer es cambiarla.
  if (estado.sesion.usuario.debeCambiarPassword && location.pathname !== "/cambiar-password") {
    return <Navigate to="/cambiar-password" replace />;
  }
  return <Outlet />;
}

// Con una lista, alcanza con tener cualquiera de esos permisos.
export function RequirePermiso({ permiso }: { permiso: Permiso | Permiso[] }) {
  const { puede } = useAuth();
  if (!(Array.isArray(permiso) ? permiso : [permiso]).some(puede)) return <SinAcceso />;
  return <Outlet />;
}

function Cargando() {
  const { t } = useT();
  return <p className="cargando">{t("comun.cargando")}</p>;
}

function SinAcceso() {
  const { t } = useT();
  return (
    <section className="card">
      <h1>{t("acceso.titulo")}</h1>
      <p>{t("acceso.texto")}</p>
    </section>
  );
}
