import { useEffect, useRef, useState, type ReactNode } from "react";
import { NavLink, Outlet, useLocation } from "react-router";
import { authApi } from "../features/auth/api";
import { useAuth } from "../features/auth/AuthProvider";
import type { Permiso } from "../features/auth/api";
import { SesionPorVencer } from "../features/auth/components/SesionPorVencer";
import { ConfirmarAsistencia } from "../features/turnos/ConfirmarAsistencia";
import { useMiHistoria } from "../features/historia/api";
import { HistoriaAlEntrar } from "../features/historia/HistoriaAlEntrar";
import { Logo } from "../shared/ui/Logo";
import { useTema } from "../shared/ui/tema";
import { nombreRol, useT, type Clave } from "../shared/i18n";
import { IDIOMAS, type Idioma } from "../shared/i18n/textos";

// punto: aviso de algo pendiente (por ejemplo, la historia sin cargar).
type Item = { to: string; texto: string; punto?: boolean };
type Grupo = { titulo: string; items: Item[] };

// El menú se arma con los permisos del usuario: cada item aparece solo si
// puede usarlo. Es solo comodidad: la API rechaza igual lo que no tenga permitido.
function armarMenu(
  puede: (p: Permiso) => boolean,
  conEmprendimiento: boolean,
  t: (c: Clave) => string,
  historiaPendiente = false,
): { sueltos: Item[]; grupos: Grupo[] } {
  const si = (p: Permiso, item: Item) => (puede(p) ? [item] : []);
  const grupos: Grupo[] = [
    {
      titulo: t("menu.inventario"),
      items: [
        ...si("productos.ver", { to: "/productos", texto: t("menu.productos") }),
        ...si("stock.ver", { to: "/stock", texto: t("menu.stock") }),
        ...si("comunidades.ver", { to: "/comunidades", texto: t("menu.comunidades") }),
        ...si("emprendimientos.ver", { to: "/emprendimientos", texto: t("menu.emprendedores") }),
      ],
    },
    {
      titulo: t("menu.plata"),
      items: [
        ...si("saldos.ver", { to: "/saldos", texto: t("menu.saldos") }),
        ...si("retiros.ver", { to: "/retiros", texto: t("menu.retiros") }),
      ],
    },
    {
      titulo: t("menu.admin"),
      items: [
        ...si("reportes.ver", { to: "/reportes", texto: t("menu.reportes") }),
        ...si("historias.gestionar", { to: "/historias", texto: t("menu.historias") }),
        ...si("usuarios.gestionar", { to: "/usuarios", texto: t("menu.usuarios") }),
        ...si("roles.gestionar", { to: "/roles", texto: t("menu.roles") }),
        ...si("configuracion.gestionar", { to: "/configuracion", texto: t("menu.configuracion") }),
        ...si("auditoria.ver", { to: "/auditoria", texto: t("menu.auditoria") }),
      ],
    },
  ];
  return {
    sueltos: [
      { to: "/", texto: t("menu.inicio") },
      ...si("ventas.crear", { to: "/caja", texto: t("menu.caja") }),
      ...si("ventas.ver", { to: "/ventas", texto: t("menu.ventas") }),
      ...(conEmprendimiento && puede("saldos.ver") ? [{ to: "/mis-ventas", texto: t("menu.misVentas") }] : []),
      ...(puede("turnos.anotarse") || puede("turnos.gestionar") ? [{ to: "/turnos", texto: t("menu.turnero") }] : []),
      ...(conEmprendimiento && puede("historias.cargar")
        ? [{ to: "/mi-historia", texto: t("menu.miHistoria"), punto: historiaPendiente }]
        : []),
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
  const { usuario, logout, puede, elegirIdioma } = useAuth();
  const { tema, alternar } = useTema();
  const [menuAbierto, setMenuAbierto] = useState(false);
  const { pathname } = useLocation();
  const { t, idioma } = useT();
  const { data: miHistoria } = useMiHistoria(!!usuario?.emprendimiento && puede("historias.cargar"));
  const { sueltos, grupos } = armarMenu(puede, !!usuario?.emprendimiento, t, !!miHistoria && !miHistoria.respuestas);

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
        <NavLink to="/" className="brand" aria-label={t("app.irAlInicio")}>
          <Logo />
        </NavLink>

        {/* Escritorio: links sueltos y desplegables por grupo. */}
        <nav className="menu-escritorio" aria-label={t("menu.principal")}>
          {sueltos.map((i) => (
            <NavLink key={i.to} to={i.to} end={i.to === "/"}>
              {i.texto}
              {i.punto && <span className="punto-aviso" aria-label={t("menu.pendiente")} />}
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
            etiqueta={t("perfil.cuentaDe", { nombre: usuario.nombre })}
            boton={
              <span className="avatar">
                {iniciales(usuario.nombre)}
              </span>
            }
          >
            <div className="perfil-cabecera">
              <span className="avatar grande">{iniciales(usuario.nombre)}</span>
              <div>
                <strong>{t("perfil.hola", { nombre: usuario.nombre.split(" ")[0]! })}</strong>
                <span className="detalle">
                  {usuario.usuario} · {nombreRol(t, usuario.rol)}
                  {usuario.emprendimiento ? ` · ${usuario.emprendimiento.codigo}` : ""}
                </span>
              </div>
            </div>
            <NavLink to="/cambiar-password">{t("perfil.cambiarPassword")}</NavLink>
            <label className="item-menu idioma">
              {t("idioma.elegir")}
              <select value={idioma} onChange={(e) => elegirIdioma(e.target.value as Idioma)}>
                {(Object.keys(IDIOMAS) as Idioma[]).map((i) => (
                  <option key={i} value={i}>
                    {IDIOMAS[i]["idioma.nombre"]}
                  </option>
                ))}
              </select>
            </label>
            <button type="button" className="item-menu" onClick={alternar}>
              {tema === "dark" ? t("perfil.modoClaro") : t("perfil.modoOscuro")}
            </button>
            <button type="button" className="item-menu" onClick={() => void authApi.logoutTodas().then(logout)}>
              {t("perfil.salirTodos")}
            </button>
            <button type="button" className="item-menu salir" onClick={() => void logout()}>
              {t("perfil.salir")}
            </button>
          </Desplegable>
        )}

        <button
          type="button"
          className="hamburguesa"
          onClick={() => setMenuAbierto((v) => !v)}
          aria-expanded={menuAbierto}
          aria-controls="menu-celular"
          aria-label={menuAbierto ? t("menu.cerrar") : t("menu.abrir")}
        >
          {menuAbierto ? "✕" : "☰"}
        </button>
      </header>

      {/* Celular: el menú ocupa la pantalla, con una sección por grupo. */}
      {menuAbierto && (
        <nav id="menu-celular" className="menu-celular no-imprimir" aria-label={t("menu.principal")}>
          <div className="seccion">
            {sueltos.map((i) => (
              <NavLink key={i.to} to={i.to} end={i.to === "/"}>
                {i.texto}
                {i.punto && <span className="punto-aviso" aria-label={t("menu.pendiente")} />}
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
      <HistoriaAlEntrar />
    </div>
  );
}
