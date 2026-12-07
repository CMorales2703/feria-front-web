import { useQuery } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { useAuth } from "../auth/AuthProvider";
import { apiFetch, patchJson, postJson } from "../../shared/api/client";
import { useComunidades, useEmprendimientos } from "../../shared/api/consultas";
import type { Alcance } from "../auth/api";
import type { Rol, UsuarioAdmin } from "../../shared/api/tipos";
import { MensajeError } from "../../shared/ui/Error";
import { useGuardar } from "../../shared/ui/hooks";

const ALCANCES: { valor: Alcance; texto: string }[] = [
  { valor: "todo", texto: "Toda la feria" },
  { valor: "comunidades", texto: "Sus comunidades a cargo (Lonco)" },
  { valor: "propio", texto: "Solo lo suyo (Emprendedor)" },
];

const useRoles = () => useQuery({ queryKey: ["roles"], queryFn: () => apiFetch<{ data: Rol[] }>("/roles").then((r) => r.data) });

export function UsuariosPage() {
  const { usuario: yo } = useAuth();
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
        <h1>Usuarios</h1>
        <button onClick={() => setEditando("nuevo")}>Nuevo usuario</button>
      </div>
      {editando && <FormularioUsuario u={editando === "nuevo" ? null : editando} esYo={editando !== "nuevo" && editando.id === yo?.id} onCerrar={() => setEditando(null)} />}
      {reseteando && <ResetPassword u={reseteando} onCerrar={() => setReseteando(null)} />}
      <MensajeError error={error} />
      <div className="card tabla-scroll">
        <table className="tabla">
          <thead>
            <tr>
              <th>Usuario</th>
              <th>Nombre</th>
              <th>Rol</th>
              <th>Ve</th>
              <th>Estado</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {data.map((u) => (
              <tr key={u.id} className={u.activo ? "" : "anulada"}>
                <td>{u.usuario}</td>
                <td>{u.nombre}</td>
                <td>{u.rolNombre}</td>
                <td>
                  {u.rolAlcance === "todo"
                    ? "Toda la feria"
                    : u.rolAlcance === "comunidades"
                      ? coms
                          .filter((c) => u.comunidadIds.includes(c.id))
                          .map((c) => c.nomenclatura)
                          .join(", ") || "Ninguna comunidad"
                      : (emps.find((e) => e.id === u.emprendimientoId)?.nombre ?? "Sin emprendimiento")}
                </td>
                <td>{!u.activo ? "Inactivo" : u.bloqueado ? "Bloqueado" : u.debeCambiarPassword ? "Contraseña temporal" : "Activo"}</td>
                <td className="acciones-fila">
                  <button className="secundario" onClick={() => setEditando(u)}>
                    Editar
                  </button>
                  <button className="secundario" onClick={() => setReseteando(u)}>
                    Contraseña
                  </button>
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
        : { nombre: f.nombre, rolId: f.rolId, emprendimientoId, comunidadIds, activo: f.activo }
      : { usuario: f.usuario, nombre: f.nombre, rolId: f.rolId, emprendimientoId, comunidadIds, passwordTemporal: f.passwordTemporal };
    guardar.mutate(datos, { onSuccess: onCerrar });
  };
  return (
    <form className="card form" onSubmit={alEnviar}>
      <h2>{u ? `Editar ${u.usuario}` : "Nuevo usuario"}</h2>
      {!u && (
        <label>
          Usuario (para entrar)
          <input value={f.usuario} onChange={(e) => setF({ ...f, usuario: e.target.value })} required pattern="[a-z0-9._\-]{3,30}" />
        </label>
      )}
      <label>
        Nombre
        <input value={f.nombre} onChange={(e) => setF({ ...f, nombre: e.target.value })} required maxLength={100} />
      </label>
      {!esYo && (
        <>
          <label>
            Rol
            <select value={f.rolId} onChange={(e) => setF({ ...f, rolId: Number(e.target.value) })} required>
              <option value={0} disabled>
                Elegí un rol
              </option>
              {roles.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.nombre}
                </option>
              ))}
            </select>
          </label>
          {alcance === "propio" && (
            <label>
              Emprendedor (ve solo lo suyo)
              <select
                value={f.emprendimientoId ?? ""}
                onChange={(e) => setF({ ...f, emprendimientoId: e.target.value ? Number(e.target.value) : null })}
              >
                <option value="">Ninguno</option>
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
              <legend>Comunidades a cargo (al menos una)</legend>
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
              {!coms.length && <p className="ayuda">Primero creá una comunidad.</p>}
            </fieldset>
          )}
        </>
      )}
      {!u && (
        <label>
          Contraseña temporal (mínimo 10; la cambia al entrar)
          <input value={f.passwordTemporal} onChange={(e) => setF({ ...f, passwordTemporal: e.target.value })} required minLength={10} autoComplete="new-password" />
        </label>
      )}
      {u && !esYo && (
        <label className="check">
          <input type="checkbox" checked={f.activo} onChange={(e) => setF({ ...f, activo: e.target.checked })} /> Activo
        </label>
      )}
      <MensajeError error={guardar.error} />
      <div className="acciones">
        <button type="button" className="secundario" onClick={onCerrar}>
          Cancelar
        </button>
        <button type="submit" disabled={guardar.isPending}>
          Guardar
        </button>
      </div>
    </form>
  );
}

function ResetPassword({ u, onCerrar }: { u: UsuarioAdmin; onCerrar: () => void }) {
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
      <h2>Contraseña temporal para {u.usuario}</h2>
      <p className="ayuda">Cierra todas sus sesiones y la tiene que cambiar al entrar.</p>
      <input value={pass} onChange={(e) => setPass(e.target.value)} minLength={10} required autoComplete="new-password" />
      <MensajeError error={guardar.error} />
      <div className="acciones">
        <button type="button" className="secundario" onClick={onCerrar}>
          Cancelar
        </button>
        <button type="submit" disabled={guardar.isPending}>
          Guardar
        </button>
      </div>
    </form>
  );
}

export function RolesPage() {
  const { data: roles = [], error } = useRoles();
  const { data: catalogo = [] } = useQuery({
    queryKey: ["permisos"],
    queryFn: () => apiFetch<{ data: { clave: string; descripcion: string }[] }>("/roles/permisos").then((r) => r.data),
  });
  const [editando, setEditando] = useState<Rol | "nuevo" | null>(null);
  return (
    <section>
      <div className="encabezado">
        <h1>Roles y permisos</h1>
        <button onClick={() => setEditando("nuevo")}>Nuevo rol</button>
      </div>
      {editando && <FormularioRol rol={editando === "nuevo" ? null : editando} catalogo={catalogo} onCerrar={() => setEditando(null)} />}
      <MensajeError error={error} />
      <div className="card tabla-scroll">
        <table className="tabla">
          <thead>
            <tr>
              <th>Permiso</th>
              {roles.map((r) => (
                <th key={r.id}>
                  {r.nombre}{" "}
                  {!r.sistema && (
                    <button className="secundario" onClick={() => setEditando(r)}>
                      Editar
                    </button>
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>
                <strong>Qué datos ve</strong>
              </td>
              {roles.map((r) => (
                <td key={r.id} className="centro">
                  {ALCANCES.find((a) => a.valor === r.alcance)?.texto}
                </td>
              ))}
            </tr>
            {catalogo.map((p) => (
              <tr key={p.clave}>
                <td title={p.clave}>{p.descripcion}</td>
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
      <h2>{rol ? `Editar ${rol.nombre}` : "Nuevo rol"}</h2>
      {!rol && (
        <label>
          Clave (sin espacios)
          <input value={clave} onChange={(e) => setClave(e.target.value)} required pattern="[a-z][a-z0-9_]{2,29}" />
        </label>
      )}
      <label>
        Nombre
        <input value={nombre} onChange={(e) => setNombre(e.target.value)} required maxLength={60} />
      </label>
      <label>
        Qué datos ve
        <select value={alcance} onChange={(e) => setAlcance(e.target.value as Alcance)}>
          {ALCANCES.map((a) => (
            <option key={a.valor} value={a.valor}>
              {a.texto}
            </option>
          ))}
        </select>
      </label>
      <fieldset>
        <legend>Permisos</legend>
        {catalogo.map((p) => (
          <label key={p.clave} className="check">
            <input
              type="checkbox"
              checked={permisos.includes(p.clave)}
              onChange={(e) => setPermisos(e.target.checked ? [...permisos, p.clave] : permisos.filter((x) => x !== p.clave))}
            />{" "}
            {p.descripcion}
          </label>
        ))}
      </fieldset>
      <MensajeError error={guardar.error} />
      <div className="acciones">
        <button type="button" className="secundario" onClick={onCerrar}>
          Cancelar
        </button>
        <button type="submit" disabled={guardar.isPending}>
          Guardar
        </button>
      </div>
    </form>
  );
}
