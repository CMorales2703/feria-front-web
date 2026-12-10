import { createBrowserRouter } from "react-router";
import { AuditoriaPage } from "../features/auditoria/AuditoriaPage";
import { RequireAuth, RequirePermiso } from "../features/auth/components/RequireAuth";
import { CambiarPasswordPage } from "../features/auth/pages/CambiarPasswordPage";
import { LoginPage } from "../features/auth/pages/LoginPage";
import { CajaPage } from "../features/caja/CajaPage";
import { ConfiguracionPage } from "../features/configuracion/ConfiguracionPage";
import { ComunidadesPage } from "../features/comunidades/ComunidadesPage";
import { EmprendimientosPage } from "../features/emprendimientos/EmprendimientosPage";
import { InicioPage } from "../features/inicio/InicioPage";
import { ProductosPage } from "../features/productos/ProductosPage";
import { ReportesPage } from "../features/reportes/ReportesPage";
import { RetirosPage } from "../features/retiros/RetirosPage";
import { SaldosPage } from "../features/saldos/SaldosPage";
import { StockPage } from "../features/stock/StockPage";
import { RolesPage, UsuariosPage } from "../features/usuarios/UsuariosPage";
import { TurnosPage } from "../features/turnos/TurnosPage";
import { VentasPage } from "../features/ventas/VentasPage";
import type { Permiso } from "../features/auth/api";
import { Layout } from "./Layout";
import { MisVentasPage } from "../features/mis-ventas/MisVentasPage";
import { MiHistoriaPage } from "../features/historia/MiHistoriaPage";
import { HistoriasPage } from "../features/historia/HistoriasPage";
import { NotFoundPage } from "./NotFoundPage";

// /login es pública. Todo lo demás pide sesión (RequireAuth) y cada pantalla
// su permiso (RequirePermiso). Así, escribir la URL a mano no abre una
// pantalla que el usuario no puede usar. La seguridad real está en la API.
const conPermiso = (permiso: Permiso | Permiso[], path: string, element: React.ReactNode) => ({
  element: <RequirePermiso permiso={permiso} />,
  children: [{ path, element }],
});

export const router = createBrowserRouter([
  { path: "/login", element: <LoginPage /> },
  {
    element: <RequireAuth />,
    children: [
      {
        element: <Layout />,
        children: [
          { path: "/", element: <InicioPage /> },
          { path: "/cambiar-password", element: <CambiarPasswordPage /> },
          conPermiso("ventas.crear", "/caja", <CajaPage />),
          conPermiso("ventas.ver", "/ventas", <VentasPage />),
          conPermiso("saldos.ver", "/mis-ventas", <MisVentasPage />),
          conPermiso(["turnos.anotarse", "turnos.gestionar"], "/turnos", <TurnosPage />),
          conPermiso("productos.ver", "/productos", <ProductosPage />),
          conPermiso("stock.ver", "/stock", <StockPage />),
          conPermiso("comunidades.ver", "/comunidades", <ComunidadesPage />),
          conPermiso("emprendimientos.ver", "/emprendimientos", <EmprendimientosPage />),
          conPermiso("retiros.ver", "/retiros", <RetirosPage />),
          conPermiso("saldos.ver", "/saldos", <SaldosPage />),
          conPermiso("usuarios.gestionar", "/usuarios", <UsuariosPage />),
          conPermiso("roles.gestionar", "/roles", <RolesPage />),
          conPermiso("configuracion.gestionar", "/configuracion", <ConfiguracionPage />),
          conPermiso("auditoria.ver", "/auditoria", <AuditoriaPage />),
          conPermiso("reportes.ver", "/reportes", <ReportesPage />),
          conPermiso("historias.cargar", "/mi-historia", <MiHistoriaPage />),
          conPermiso("historias.gestionar", "/historias", <HistoriasPage />),
          { path: "*", element: <NotFoundPage /> },
        ],
      },
    ],
  },
]);
