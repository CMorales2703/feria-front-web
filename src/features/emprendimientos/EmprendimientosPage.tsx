import { useState, type FormEvent } from "react";
import { useAuth } from "../auth/AuthProvider";
import { patchJson, postJson } from "../../shared/api/client";
import { useEmprendimientos } from "../../shared/api/consultas";
import type { Emprendimiento } from "../../shared/api/tipos";
import { MensajeError } from "../../shared/ui/Error";
import { useGuardar } from "../../shared/ui/hooks";

// Hoja "Códigos Emprendedorxs". Alias, CVU y mail solo los manda la API a
// quien tiene el permiso emprendimientos.datos_pago.
export function EmprendimientosPage() {
  const { puede } = useAuth();
  const { data = [], error } = useEmprendimientos();
  const [editando, setEditando] = useState<Emprendimiento | "nuevo" | null>(null);
  const verPago = puede("emprendimientos.datos_pago");

  return (
    <section>
      <div className="encabezado">
        <h1>Emprendimientos</h1>
        {puede("emprendimientos.gestionar") && <button onClick={() => setEditando("nuevo")}>Nuevo emprendimiento</button>}
      </div>
      {editando && <Formulario e={editando === "nuevo" ? null : editando} verPago={verPago} onCerrar={() => setEditando(null)} />}
      <MensajeError error={error} />
      <div className="card tabla-scroll">
        <table className="tabla">
          <thead>
            <tr>
              <th>Código</th>
              <th>Emprendimiento</th>
              <th>Responsable</th>
              <th>Rubro</th>
              {verPago && (
                <>
                  <th>Alias</th>
                  <th>CVU</th>
                  <th>Mail</th>
                </>
              )}
              {puede("emprendimientos.gestionar") && <th />}
            </tr>
          </thead>
          <tbody>
            {data.map((e) => (
              <tr key={e.id} className={e.activo ? "" : "anulada"}>
                <td>{e.codigo}</td>
                <td>{e.nombre}</td>
                <td>{e.responsable}</td>
                <td>{e.rubro}</td>
                {verPago && (
                  <>
                    <td>{e.alias}</td>
                    <td>{e.cvu}</td>
                    <td>{e.mail}</td>
                  </>
                )}
                {puede("emprendimientos.gestionar") && (
                  <td>
                    <button className="secundario" onClick={() => setEditando(e)}>
                      Editar
                    </button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function Formulario({ e, verPago, onCerrar }: { e: Emprendimiento | null; verPago: boolean; onCerrar: () => void }) {
  const [f, setF] = useState({
    codigo: e?.codigo ?? "",
    nombre: e?.nombre ?? "",
    responsable: e?.responsable ?? "",
    rubro: e?.rubro ?? "",
    alias: e?.alias ?? "",
    cvu: e?.cvu ?? "",
    mail: e?.mail ?? "",
    activo: e?.activo ?? true,
  });
  const campo = (k: keyof typeof f) => ({
    value: String(f[k]),
    onChange: (ev: { target: { value: string } }) => setF({ ...f, [k]: ev.target.value }),
  });
  const guardar = useGuardar(
    (d: Record<string, unknown>) => (e ? patchJson(`/emprendimientos/${e.id}`, d) : postJson("/emprendimientos", d)),
    [["emprendimientos"]],
  );
  const alEnviar = (ev: FormEvent) => {
    ev.preventDefault();
    const nulo = (v: string) => (v.trim() ? v.trim() : null);
    const datos: Record<string, unknown> = { nombre: f.nombre, responsable: nulo(f.responsable), rubro: nulo(f.rubro) };
    if (verPago) Object.assign(datos, { alias: nulo(f.alias), cvu: nulo(f.cvu), mail: nulo(f.mail) });
    if (e) datos.activo = f.activo;
    else datos.codigo = f.codigo.toUpperCase();
    guardar.mutate(datos, { onSuccess: onCerrar });
  };
  return (
    <form className="card form" onSubmit={alEnviar}>
      <h2>{e ? `Editar ${e.codigo}` : "Nuevo emprendimiento"}</h2>
      {!e && (
        <label>
          Código (3 letras, prefijo de sus productos)
          <input {...campo("codigo")} required pattern="[A-Za-z]{3}" maxLength={3} />
        </label>
      )}
      <label>
        Nombre
        <input {...campo("nombre")} required maxLength={100} />
      </label>
      <label>
        Responsable
        <input {...campo("responsable")} maxLength={100} />
      </label>
      <label>
        Rubro
        <input {...campo("rubro")} maxLength={60} />
      </label>
      {verPago && (
        <>
          <label>
            Alias
            <input {...campo("alias")} maxLength={60} />
          </label>
          <label>
            CVU / CBU
            <input {...campo("cvu")} inputMode="numeric" pattern="\d{22}" maxLength={22} />
          </label>
          <label>
            Mail
            <input {...campo("mail")} type="email" maxLength={120} />
          </label>
        </>
      )}
      {e && (
        <label className="check">
          <input type="checkbox" checked={f.activo} onChange={(ev) => setF({ ...f, activo: ev.target.checked })} /> Activo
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
