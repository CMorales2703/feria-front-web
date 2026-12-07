import { useEffect, useRef, useState, type ReactNode } from "react";
import { NavLink, Outlet, useLocation } from "react-router";
import { authApi } from "../features/auth/api";
import { useAuth } from "../features/auth/AuthProvider";
import type { Permiso } from "../features/auth/api";
import { SesionPorVencer } from "../features/auth/components/SesionPorVencer";
import { ConfirmarAsistencia } from "../features/turnos/ConfirmarAsistencia";
import { Logo } from "../shared/ui/Logo";
import { useTema } from "../shared/ui/tema";

type Item = { to: string; texto: string };
type Grupo = { titulo: string; items: Item[] };

// El menú se arma con los permisos del usuario: cada item aparece solo si
// puede usarlo. Es solo comodidad: la API rechaza igual lo que no tenga permitido.
function armarMenu(puede: (p: Permiso) => boolean, conEmprendimiento: boolean): { sueltos: Item[]; grupos: Grupo[] } {
  const si = (p: Permiso, item: Item) => (puede(p) ? [item] : []);
  const grupos: Grupo[] = [
    {
      titulo: "Inventario",
      items: [
        ...si("productos.ver", { to: "/productos", texto: "Productos" }),
        ...si("stock.ver", { to: "/stock", texto: "Ingresos de stock" }),
        ...si("comunidades.ver", { to: "/comunidades", texto: "Comunidades" }),
        ...si("emprendimientos.ver", { to: "/emprendimientos", texto: "Emprendedores" }),
      ],
    },
    {
      titulo: "Plata",
      items: [
        ...si("saldos.ver", { to: "/saldos", texto: "Saldos" }),
        ...si("retiros.ver", { to: "/retiros", texto: "Retiros" }),
      ],
    },
    {
      titulo: "Admin",
      items: [
        ...si("reportes.ver", { to: "/reportes", texto: "Reportes" }),
        ...si("usuarios.gestionar", { to: "/usuarios", texto: "Usuarios" }),
        ...si("roles.gestionar", { to: "/roles", texto: "Roles y permisos" }),
        ...si("configuracion.gestionar", { to: "/configuracion", texto: "Configuración" }),
        ...si("auditoria.ver", { to: "/auditoria", texto: "Auditoría" }),
      ],
    },
  ];
  return {
    sueltos: [
      { to: "/", texto: "Inicio" },
      ...si("ventas.crear", { to: "/caja", texto: "Caja" }),
      ...si("ventas.ver", { to: "/ventas", texto: "Ventas" }),
      ...(conEmprendimiento && puede("saldos.ver") ? [{ to: "/mis-ventas", texto: "Mis ventas" }] : []),
      ...(puede("turnos.anotarse") || puede("turnos.gestionar") ? [{ to: "/turnos", texto: "Turnero" }] : []),
    ],
    grupos: grupos.filter((g) => g.items.length),
  };
}

const iniciales = (nombre: string) =>
  nombre
    .split(/\s+/)
    .filter((p) => /^\p{L}/u.test(p))
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("") || "?";

// Cierra un desplegable al tocar afuera o con Escape.
function useCerrarAfuera(abierto: boolean, cerrar: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!abierto) return;
    const alTocar = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) cerrar();
    };
    const alTeclear = (e: KeyboardEvent) => {
      if (e.key === "Escape") cerrar();
    };
    document.addEventListener("pointerdown", alTocar);
    document.addEventListener("keydown", alTeclear);
    return () => {
      document.removeEventListener("pointerdown", alTocar);
      document.removeEventListener("keydown", alTeclear);
    };
  }, [abierto, cerrar]);
  return ref;
}

function Desplegable({
  boton,
  etiqueta,
  activo,
  className,
  children,
}: {
  boton: ReactNode;
  etiqueta: string;
  activo?: boolean;
  className?: string;
  children: ReactNode;
}) {
  const [abierto, setAbierto] = useState(false);
  const ref = useCerrarAfuera(abierto, () => setAbierto(false));
  const { pathname } = useLocation();
  useEffect(() => setAbierto(false), [pathname]);
  return (
    <div className={`desplegable-menu ${className ?? ""}`} ref={ref}>
      <button
        type="button"
        className={`boton-menu${activo ? " active" : ""}`}
        aria-expanded={abierto}
        aria-haspopup="true"
        aria-label={etiqueta}
        onClick={() => setAbierto((v) => !v)}
      >
        {boton}
      </button>
      {abierto && <div className="panel-menu">{children}</div>}
    </div>
  );
}

export function Layout() {
  const { usuario, logout, puede } = useAuth();
  const { tema, alternar } = useTema();
  const [menuAbierto, setMenuAbierto] = useState(false);
  const { pathname } = useLocation();
  const { sueltos, grupos } = armarMenu(puede, !!usuario?.emprendimiento);

  // Al cambiar de pantalla, el menú del celular se cierra solo.
  useEffect(() => setMenuAbierto(false), [pathname]);
  // Con el menú del celular abierto, la página de atrás no se desplaza.
  useEffect(() => {
    document.body.classList.toggle("sin-scroll", menuAbierto);
  }, [menuAbierto]);

  const enGrupo = (g: Grupo) => g.items.some((i) => pathname.startsWith(i.to));

  return (
    <div className="layout">
      <header className="topbar no-imprimir">
        <NavLink to="/" className="brand" aria-label="Feria Comunitaria, inicio">
          <Logo />
        </NavLink>

        {/* Escritorio: links sueltos y desplegables por grupo. */}
        <nav className="menu-escritorio" aria-label="Menú principal">
          {sueltos.map((i) => (
            <NavLink key={i.to} to={i.to} end={i.to === "/"}>
              {i.texto}
            </NavLink>
          ))}
          {grupos.map((g) => (
            <Desplegable key={g.titulo} etiqueta={g.titulo} activo={enGrupo(g)} boton={<>{g.titulo} ▾</>}>
              {g.items.map((i) => (
                <NavLink key={i.to} to={i.to}>
                  {i.texto}
                </NavLink>
              ))}
            </Desplegable>
          ))}
        </nav>

        {usuario && (
          <Desplegable
            className="perfil"
            etiqueta={`Cuenta de ${usuario.nombre}`}
            boton={
              <span className="avatar">
                {iniciales(usuario.nombre)}
              </span>
            }
          >
            <div className="perfil-cabecera">
              <span className="avatar grande">{iniciales(usuario.nombre)}</span>
              <div>
                <strong>Hola, {usuario.nombre.split(" ")[0]}</strong>
                <span className="detalle">
                  {usuario.usuario} · {usuario.rol.nombre}
                  {usuario.emprendimiento ? ` · ${usuario.emprendimiento.codigo}` : ""}
                </span>
              </div>
            </div>
            <NavLink to="/cambiar-password">Cambiar contraseña</NavLink>
            <button type="button" className="item-menu" onClick={alternar}>
              {tema === "dark" ? "☀ Modo claro" : "☾ Modo oscuro"}
            </button>
            <button type="button" className="item-menu" onClick={() => void authApi.logoutTodas().then(logout)}>
              Cerrar sesión en todos lados
            </button>
            <button type="button" className="item-menu salir" onClick={() => void logout()}>
              Cerrar sesión
            </button>
          </Desplegable>
        )}

        <button
          type="button"
          className="hamburguesa"
          onClick={() => setMenuAbierto((v) => !v)}
          aria-expanded={menuAbierto}
          aria-controls="menu-celular"
          aria-label={menuAbierto ? "Cerrar menú" : "Abrir menú"}
        >
          {menuAbierto ? "✕" : "☰"}
        </button>
      </header>

      {/* Celular: el menú ocupa la pantalla, con una sección por grupo. */}
      {menuAbierto && (
        <nav id="menu-celular" className="menu-celular no-imprimir" aria-label="Menú principal">
          <div className="seccion">
            {sueltos.map((i) => (
              <NavLink key={i.to} to={i.to} end={i.to === "/"}>
                {i.texto}
              </NavLink>
            ))}
          </div>
          {grupos.map((g) => (
            <div className="seccion" key={g.titulo}>
              <h2>{g.titulo}</h2>
              {g.items.map((i) => (
                <NavLink key={i.to} to={i.to}>
                  {i.texto}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
      )}

      <main>
        <Outlet />
      </main>
      <SesionPorVencer />
      <ConfirmarAsistencia />
    </div>
  );
}
