import { useState, type FormEvent } from "react";
import { Link } from "react-router";
import { useAuth } from "../auth/AuthProvider";
import { patchJson, postJson } from "../../shared/api/client";
import { useComunidades } from "../../shared/api/consultas";
import type { Comunidad } from "../../shared/api/tipos";
import { MensajeError } from "../../shared/ui/Error";
import { useGuardar } from "../../shared/ui/hooks";

// Comunidad > Emprendedor > Producto. La nomenclatura (3 letras) encabeza los
// códigos de sus emprendedores (MAP007) y productos (MAP007000123).
// Los Loncos a cargo se asignan desde Usuarios.
export function ComunidadesPage() {
  const { puede } = useAuth();
  const { data = [], error } = useComunidades();
  const [editando, setEditando] = useState<Comunidad | "nueva" | null>(null);
  const gestiona = puede("comunidades.gestionar");

  return (
    <section>
      <div className="encabezado">
        <h1>Comunidades</h1>
        {gestiona && <button onClick={() => setEditando("nueva")}>Nueva comunidad</button>}
      </div>
      {editando && <Formulario c={editando === "nueva" ? null : editando} onCerrar={() => setEditando(null)} />}
      <MensajeError error={error} />
      <div className="card tabla-scroll">
        <table className="tabla">
          <thead>
            <tr>
              <th>Nomenclatura</th>
              <th>Comunidad</th>
              <th className="num">Emprendedores</th>
              {gestiona && <th>Loncos a cargo</th>}
              {gestiona && <th />}
            </tr>
          </thead>
          <tbody>
            {data.map((c) => (
              <tr key={c.id} className={c.activo ? "" : "anulada"}>
                <td>{c.nomenclatura}</td>
                <td>
                  {c.nombre}
                  {c.descripcion && <small className="ayuda"> · {c.descripcion}</small>}
                </td>
                <td className="num">
                  <Link to={`/emprendimientos?comunidad=${c.id}`}>{c.emprendedores}</Link>
                </td>
                {gestiona && <td>{c.loncos?.map((l) => l.nombre).join(", ") || <span className="ayuda">Sin Lonco</span>}</td>}
                {gestiona && (
                  <td>
                    <button className="secundario" onClick={() => setEditando(c)}>
                      Editar
                    </button>
                  </td>
                )}
              </tr>
            ))}
            {!data.length && (
              <tr>
                <td colSpan={5} className="ayuda">
                  No hay comunidades para mostrar.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function Formulario({ c, onCerrar }: { c: Comunidad | null; onCerrar: () => void }) {
  const [f, setF] = useState({
    nomenclatura: c?.nomenclatura ?? "",
    nombre: c?.nombre ?? "",
    descripcion: c?.descripcion ?? "",
    activo: c?.activo ?? true,
  });
  const guardar = useGuardar(
    (d: Record<string, unknown>) => (c ? patchJson(`/comunidades/${c.id}`, d) : postJson("/comunidades", d)),
    [["comunidades"]],
  );
  const alEnviar = (ev: FormEvent) => {
    ev.preventDefault();
    const descripcion = f.descripcion.trim() || null;
    guardar.mutate(
      c ? { nombre: f.nombre, descripcion, activo: f.activo } : { nomenclatura: f.nomenclatura.toUpperCase(), nombre: f.nombre, descripcion },
      { onSuccess: onCerrar },
    );
  };
  return (
    <form className="card form" onSubmit={alEnviar}>
      <h2>{c ? `Editar ${c.nomenclatura}` : "Nueva comunidad"}</h2>
      {!c && (
        <label>
          Nomenclatura (3 letras, encabeza los códigos; no se puede cambiar después)
          <input
            value={f.nomenclatura}
            onChange={(e) => setF({ ...f, nomenclatura: e.target.value })}
            required
            pattern="[A-Za-z]{3}"
            maxLength={3}
          />
        </label>
      )}
      <label>
        Nombre
        <input value={f.nombre} onChange={(e) => setF({ ...f, nombre: e.target.value })} required maxLength={100} />
      </label>
      <label>
        Descripción
        <input value={f.descripcion} onChange={(e) => setF({ ...f, descripcion: e.target.value })} maxLength={300} />
      </label>
      {c && (
        <label className="check">
          <input type="checkbox" checked={f.activo} onChange={(e) => setF({ ...f, activo: e.target.checked })} /> Activa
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
