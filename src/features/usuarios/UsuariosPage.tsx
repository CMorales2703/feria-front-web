import { useQuery } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { useAuth } from "../auth/AuthProvider";
import { apiFetch, patchJson, postJson } from "../../shared/api/client";
import { useComunidades, useEmprendimientos } from "../../shared/api/consultas";
import type { Alcance } from "../auth/api";
import type { Rol, UsuarioAdmin } from "../../shared/api/tipos";
import { MensajeError } from "../../shared/ui/Error";
import { useGuardar } from "../../shared/ui/hooks";
import { nombreRol, useT, type Clave } from "../../shared/i18n";
import { es } from "../../shared/i18n/textos";

const ALCANCES: Alcance[] = ["todo", "comunidades", "propio"];

// La descripción del permiso en el idioma elegido; si no hay texto, la de la API.
const textoPermiso = (t: (c: Clave) => string, p: { clave: string; descripcion: string }) => {
  const clave = `permiso.${p.clave}` as Clave;
  return clave in es ? t(clave) : p.descripcion;
};

const useRoles = () => useQuery({ queryKey: ["roles"], queryFn: () => apiFetch<{ data: Rol[] }>("/roles").then((r) => r.data) });

export function UsuariosPage() {
  const { usuario: yo, puede } = useAuth();
  const { t } = useT();
  // El Coordinador ve, edita datos y restablece contraseñas, pero no crea
  // usuarios, no cambia roles ni toca al Admin (la API lo vuelve a verificar).
  const crea = puede("usuarios.gestionar");
  const tocable = (u: UsuarioAdmin) => crea || u.rolClave !== "admin";
  const { data = [], error } = useQuery({
    queryKey: ["usuarios"],
    queryFn: () => apiFetch<{ data: UsuarioAdmin[] }>("/usuarios").then((r) => r.data),
  });
  const { data: emps = [] } = useEmprendimientos();
  const { data: coms = [] } = useComunidades();
  const [editando, setEditando] = useState<UsuarioAdmin | "nuevo" | null>(null);
  const [reseteando, setReseteando] = useState<UsuarioAdmin | null>(null);

  return (
    <section>
      <div className="encabezado">
        <h1>{t("usuarios.titulo")}</h1>
        {crea && <button onClick={() => setEditando("nuevo")}>{t("usuarios.nuevo")}</button>}
      </div>
      {editando && <FormularioUsuario u={editando === "nuevo" ? null : editando} esYo={editando !== "nuevo" && editando.id === yo?.id} onCerrar={() => setEditando(null)} />}
      {reseteando && <ResetPassword u={reseteando} onCerrar={() => setReseteando(null)} />}
      <MensajeError error={error} />
      <div className="card tabla-scroll">
        <table className="tabla">
          <thead>
            <tr>
              <th>{t("usuarios.usuario")}</th>
              <th>{t("comun.nombre")}</th>
              <th>{t("usuarios.rol")}</th>
              <th>{t("usuarios.ve")}</th>
              <th>{t("usuarios.estado")}</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {data.map((u) => (
              <tr key={u.id} className={u.activo ? "" : "anulada"}>
                <td>{u.usuario}</td>
                <td>{u.nombre}</td>
                <td>{nombreRol(t, { clave: u.rolClave, nombre: u.rolNombre })}</td>
                <td>
                  {u.rolAlcance === "todo"
                    ? t("alcance.todo")
                    : u.rolAlcance === "comunidades"
                      ? coms
                          .filter((c) => u.comunidadIds.includes(c.id))
                          .map((c) => c.nomenclatura)
                          .join(", ") || t("usuarios.ningunaComunidad")
                      : (emps.find((e) => e.id === u.emprendimientoId)?.nombre ?? t("usuarios.sinEmprendimiento"))}
                </td>
                <td>{!u.activo ? t("comun.inactivo") : u.bloqueado ? t("usuarios.bloqueado") : u.debeCambiarPassword ? t("usuarios.temporal") : t("comun.activo")}</td>
                <td className="acciones">
                  {puede("usuarios.editar") && tocable(u) && (
                    <button className="secundario" onClick={() => setEditando(u)}>
                      {t("comun.editar")}
                    </button>
                  )}
                  {puede("usuarios.restablecer") && tocable(u) && u.id !== yo?.id && (
                    <button className="secundario" onClick={() => setReseteando(u)}>
                      {t("usuarios.password")}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function FormularioUsuario({ u, esYo, onCerrar }: { u: UsuarioAdmin | null; esYo: boolean; onCerrar: () => void }) {
  const { t } = useT();
  const cambiaRol = useAuth().puede("usuarios.gestionar");
  const { data: roles = [] } = useRoles();
  const { data: emps = [] } = useEmprendimientos();
  const { data: coms = [] } = useComunidades();
  const [f, setF] = useState({
    usuario: u?.usuario ?? "",
    nombre: u?.nombre ?? "",
    rolId: u?.rolId ?? 0,
    emprendimientoId: u?.emprendimientoId ?? null,
    comunidadIds: u?.comunidadIds ?? [],
    activo: u?.activo ?? true,
    passwordTemporal: "",
  });
  const guardar = useGuardar((d: Record<string, unknown>) => (u ? patchJson(`/usuarios/${u.id}`, d) : postJson("/usuarios", d)), [["usuarios"]]);
  const alcance = roles.find((r) => r.id === f.rolId)?.alcance;
  const alEnviar = (e: FormEvent) => {
    e.preventDefault();
    // Solo se manda lo que aplica al rol elegido.
    const emprendimientoId = alcance === "propio" ? f.emprendimientoId : null;
    const comunidadIds = alcance === "comunidades" ? f.comunidadIds : [];
    const datos: Record<string, unknown> = u
      ? esYo
        ? { nombre: f.nombre }
        : { nombre: f.nombre, ...(cambiaRol ? { rolId: f.rolId } : {}), emprendimientoId, comunidadIds, activo: f.activo }
      : { usuario: f.usuario, nombre: f.nombre, rolId: f.rolId, emprendimientoId, comunidadIds, passwordTemporal: f.passwordTemporal };
    guardar.mutate(datos, { onSuccess: onCerrar });
  };
  return (
    <form className="card form" onSubmit={alEnviar}>
      <h2>{u ? t("usuarios.editar", { nombre: u.usuario }) : t("usuarios.nuevo")}</h2>
      {!u && (
        <label>
          {t("usuarios.usuarioEntrar")}
          <input value={f.usuario} onChange={(e) => setF({ ...f, usuario: e.target.value })} required pattern="[a-z0-9._\-]{3,30}" />
        </label>
      )}
      <label>
        {t("comun.nombre")}
        <input value={f.nombre} onChange={(e) => setF({ ...f, nombre: e.target.value })} required maxLength={100} />
      </label>
      {!esYo && (
        <>
          {!cambiaRol && (
            <p className="ayuda">
              {t("usuarios.rol")}: <strong>{u ? nombreRol(t, { clave: u.rolClave, nombre: u.rolNombre }) : ""}</strong>
            </p>
          )}
          <label hidden={!cambiaRol}>
            {t("usuarios.rol")}
            <select value={f.rolId} onChange={(e) => setF({ ...f, rolId: Number(e.target.value) })} required>
              <option value={0} disabled>
                {t("usuarios.elegirRol")}
              </option>
              {roles.map((r) => (
                <option key={r.id} value={r.id}>
                  {nombreRol(t, r)}
                </option>
              ))}
            </select>
          </label>
          {alcance === "propio" && (
            <label>
              {t("usuarios.emprendedorPropio")}
              <select
                value={f.emprendimientoId ?? ""}
                onChange={(e) => setF({ ...f, emprendimientoId: e.target.value ? Number(e.target.value) : null })}
              >
                <option value="">{t("usuarios.ninguno")}</option>
                {emps.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.codigo} · {e.nombre}
                  </option>
                ))}
              </select>
            </label>
          )}
          {alcance === "comunidades" && (
            <fieldset>
              <legend>{t("usuarios.comunidadesACargo")}</legend>
              {coms.map((c) => (
                <label key={c.id} className="check">
                  <input
                    type="checkbox"
                    checked={f.comunidadIds.includes(c.id)}
                    onChange={(e) =>
                      setF({
                        ...f,
                        comunidadIds: e.target.checked ? [...f.comunidadIds, c.id] : f.comunidadIds.filter((x) => x !== c.id),
                      })
                    }
                  />{" "}
                  {c.nomenclatura} · {c.nombre}
                </label>
              ))}
              {!coms.length && <p className="ayuda">{t("usuarios.primeroComunidad")}</p>}
            </fieldset>
          )}
        </>
      )}
      {!u && (
        <label>
          {t("usuarios.passwordTemporal")}
          <input value={f.passwordTemporal} onChange={(e) => setF({ ...f, passwordTemporal: e.target.value })} required minLength={10} autoComplete="new-password" />
        </label>
      )}
      {u && !esYo && (
        <label className="check">
          <input type="checkbox" checked={f.activo} onChange={(e) => setF({ ...f, activo: e.target.checked })} /> {t("comun.activo")}
        </label>
      )}
      <MensajeError error={guardar.error} />
      <div className="acciones">
        <button type="button" className="secundario" onClick={onCerrar}>
          {t("comun.cancelar")}
        </button>
        <button type="submit" disabled={guardar.isPending}>
          {t("comun.guardar")}
        </button>
      </div>
    </form>
  );
}

function ResetPassword({ u, onCerrar }: { u: UsuarioAdmin; onCerrar: () => void }) {
  const { t } = useT();
  const [pass, setPass] = useState("");
  const guardar = useGuardar((p: string) => postJson(`/usuarios/${u.id}/password`, { passwordTemporal: p }), [["usuarios"]]);
  return (
    <form
      className="card form"
      onSubmit={(e) => {
        e.preventDefault();
        guardar.mutate(pass, { onSuccess: onCerrar });
      }}
    >
      <h2>{t("usuarios.resetTitulo", { usuario: u.usuario })}</h2>
      <p className="ayuda">{t("usuarios.resetAyuda")}</p>
      <input value={pass} onChange={(e) => setPass(e.target.value)} minLength={10} required autoComplete="new-password" />
      <MensajeError error={guardar.error} />
      <div className="acciones">
        <button type="button" className="secundario" onClick={onCerrar}>
          {t("comun.cancelar")}
        </button>
        <button type="submit" disabled={guardar.isPending}>
          {t("comun.guardar")}
        </button>
      </div>
    </form>
  );
}

export function RolesPage() {
  const { t } = useT();
  const { data: roles = [], error } = useRoles();
  const { data: catalogo = [] } = useQuery({
    queryKey: ["permisos"],
    queryFn: () => apiFetch<{ data: { clave: string; descripcion: string }[] }>("/roles/permisos").then((r) => r.data),
  });
  const [editando, setEditando] = useState<Rol | "nuevo" | null>(null);
  return (
    <section>
      <div className="encabezado">
        <h1>{t("roles.titulo")}</h1>
        <button onClick={() => setEditando("nuevo")}>{t("roles.nuevo")}</button>
      </div>
      {editando && <FormularioRol rol={editando === "nuevo" ? null : editando} catalogo={catalogo} onCerrar={() => setEditando(null)} />}
      <MensajeError error={error} />
      <div className="card tabla-scroll">
        <table className="tabla">
          <thead>
            <tr>
              <th>{t("roles.permiso")}</th>
              {roles.map((r) => (
                <th key={r.id}>
                  {nombreRol(t, r)}{" "}
                  {!r.sistema && (
                    <button className="secundario" onClick={() => setEditando(r)}>
                      {t("comun.editar")}
                    </button>
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>
                <strong>{t("roles.queVe")}</strong>
              </td>
              {roles.map((r) => (
                <td key={r.id} className="centro">
                  {t(`alcance.${r.alcance}`)}
                </td>
              ))}
            </tr>
            {catalogo.map((p) => (
              <tr key={p.clave}>
                <td title={p.clave}>{textoPermiso(t, p)}</td>
                {roles.map((r) => (
                  <td key={r.id} className="centro">
                    {r.permisos.includes(p.clave) ? "✓" : ""}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function FormularioRol({ rol, catalogo, onCerrar }: { rol: Rol | null; catalogo: { clave: string; descripcion: string }[]; onCerrar: () => void }) {
  const { t } = useT();
  const [clave, setClave] = useState(rol?.clave ?? "");
  const [nombre, setNombre] = useState(rol?.nombre ?? "");
  const [permisos, setPermisos] = useState<string[]>(rol?.permisos ?? []);
  const [alcance, setAlcance] = useState<Alcance>(rol?.alcance ?? "propio");
  const guardar = useGuardar((d: Record<string, unknown>) => (rol ? patchJson(`/roles/${rol.id}`, d) : postJson("/roles", d)), [["roles"]]);
  return (
    <form
      className="card form"
      onSubmit={(e) => {
        e.preventDefault();
        guardar.mutate(rol ? { nombre, alcance, permisos } : { clave, nombre, alcance, permisos }, { onSuccess: onCerrar });
      }}
    >
      <h2>{rol ? t("usuarios.editar", { nombre: rol.nombre }) : t("roles.nuevo")}</h2>
      {!rol && (
        <label>
          {t("roles.clave")}
          <input value={clave} onChange={(e) => setClave(e.target.value)} required pattern="[a-z][a-z0-9_]{2,29}" />
        </label>
      )}
      <label>
        {t("comun.nombre")}
        <input value={nombre} onChange={(e) => setNombre(e.target.value)} required maxLength={60} />
      </label>
      <label>
        {t("roles.queVe")}
        <select value={alcance} onChange={(e) => setAlcance(e.target.value as Alcance)}>
          {ALCANCES.map((a) => (
            <option key={a} value={a}>
              {t(`alcance.${a}`)}
            </option>
          ))}
        </select>
      </label>
      <fieldset>
        <legend>{t("roles.permisos")}</legend>
        {catalogo.map((p) => (
          <label key={p.clave} className="check">
            <input
              type="checkbox"
              checked={permisos.includes(p.clave)}
              onChange={(e) => setPermisos(e.target.checked ? [...permisos, p.clave] : permisos.filter((x) => x !== p.clave))}
            />{" "}
            {textoPermiso(t, p)}
          </label>
        ))}
      </fieldset>
      <MensajeError error={guardar.error} />
      <div className="acciones">
        <button type="button" className="secundario" onClick={onCerrar}>
          {t("comun.cancelar")}
        </button>
        <button type="submit" disabled={guardar.isPending}>
          {t("comun.guardar")}
        </button>
      </div>
    </form>
  );
}
