import { useState, type FormEvent } from "react";
import { useSearchParams } from "react-router";
import { useAuth } from "../auth/AuthProvider";
import { patchJson, postJson } from "../../shared/api/client";
import { useComunidades, useEmprendimientos } from "../../shared/api/consultas";
import type { Emprendimiento } from "../../shared/api/tipos";
import { MensajeError } from "../../shared/ui/Error";
import { useGuardar } from "../../shared/ui/hooks";
import { useT } from "../../shared/i18n";

// Hoja "Códigos Emprendedorxs". Cada emprendedor es de una comunidad; su código
// (MAP007) se genera solo. Alias, CVU y mail solo los manda la API a quien
// tiene el permiso emprendimientos.datos_pago.
export function EmprendimientosPage() {
  const { puede, usuario } = useAuth();
  const { t } = useT();
  const { data: todos = [], error } = useEmprendimientos();
  const verComunidades = puede("comunidades.ver");
  const { data: coms = [] } = useComunidades(verComunidades);
  const [params, setParams] = useSearchParams();
  const comunidad = Number(params.get("comunidad")) || undefined;
  const data = comunidad ? todos.filter((e) => e.comunidad.id === comunidad) : todos;
  const [editando, setEditando] = useState<Emprendimiento | "nuevo" | null>(null);
  const verPago = puede("emprendimientos.datos_pago");

  return (
    <section>
      <div className="encabezado">
        <h1>{t("emprendedores.titulo")}</h1>
        {puede("emprendimientos.gestionar") && <button onClick={() => setEditando("nuevo")}>{t("emprendedores.nuevo")}</button>}
      </div>
      {verComunidades && usuario?.rol.alcance !== "propio" && coms.length > 1 && (
        <div className="card form-linea">
          <label>
            {t("comunidades.comunidad")}
            <select
              value={comunidad ?? ""}
              onChange={(ev) => setParams(ev.target.value ? { comunidad: ev.target.value } : {})}
            >
              <option value="">{t("comun.todas")}</option>
              {coms.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nomenclatura} · {c.nombre}
                </option>
              ))}
            </select>
          </label>
        </div>
      )}
      {editando && (
        <Formulario e={editando === "nuevo" ? null : editando} comunidadInicial={comunidad} verPago={verPago} onCerrar={() => setEditando(null)} />
      )}
      <MensajeError error={error} />
      <div className="card tabla-scroll">
        <table className="tabla">
          <thead>
            <tr>
              <th>{t("comun.codigo")}</th>
              <th>{t("comunidades.comunidad")}</th>
              <th>{t("comun.emprendimiento")}</th>
              <th>{t("emprendedores.responsable")}</th>
              <th>{t("emprendedores.rubro")}</th>
              {verPago && (
                <>
                  <th>{t("emprendedores.alias")}</th>
                  <th>{t("emprendedores.cvu")}</th>
                  <th>{t("emprendedores.mail")}</th>
                </>
              )}
              {puede("emprendimientos.gestionar") && <th />}
            </tr>
          </thead>
          <tbody>
            {data.map((e) => (
              <tr key={e.id} className={e.activo ? "" : "anulada"}>
                <td>{e.codigo}</td>
                <td>{e.comunidad.nombre}</td>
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
                      {t("comun.editar")}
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

function Formulario({
  e,
  comunidadInicial,
  verPago,
  onCerrar,
}: {
  e: Emprendimiento | null;
  comunidadInicial?: number;
  verPago: boolean;
  onCerrar: () => void;
}) {
  const { t } = useT();
  // Un Lonco ve solo sus comunidades: la API no le deja crear en otra.
  const { data: coms = [] } = useComunidades(!e);
  const activas = coms.filter((c) => c.activo);
  const [f, setF] = useState({
    comunidadId: comunidadInicial ?? 0,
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
    else datos.comunidadId = f.comunidadId || activas[0]?.id;
    guardar.mutate(datos, { onSuccess: onCerrar });
  };
  return (
    <form className="card form" onSubmit={alEnviar}>
      <h2>{e ? t("emprendedores.editar", { codigo: e.codigo }) : t("emprendedores.nuevo")}</h2>
      {!e && (
        <>
          <label>
            {t("comunidades.comunidad")}
            <select
              value={f.comunidadId || activas[0]?.id || ""}
              onChange={(ev) => setF({ ...f, comunidadId: Number(ev.target.value) })}
              required
            >
              {activas.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nomenclatura} · {c.nombre}
                </option>
              ))}
            </select>
          </label>
          <p className="ayuda">{t("emprendedores.codigoAyuda")}</p>
        </>
      )}
      <label>
        {t("comun.nombre")}
        <input {...campo("nombre")} required maxLength={100} />
      </label>
      <label>
        {t("emprendedores.responsable")}
        <input {...campo("responsable")} maxLength={100} />
      </label>
      <label>
        {t("emprendedores.rubro")}
        <input {...campo("rubro")} maxLength={60} />
      </label>
      {verPago && (
        <>
          <label>
            {t("emprendedores.alias")}
            <input {...campo("alias")} maxLength={60} />
          </label>
          <label>
            {t("emprendedores.cvuCbu")}
            <input {...campo("cvu")} inputMode="numeric" pattern="\d{22}" maxLength={22} />
          </label>
          <label>
            {t("emprendedores.mail")}
            <input {...campo("mail")} type="email" maxLength={120} />
          </label>
        </>
      )}
      {e && (
        <label className="check">
          <input type="checkbox" checked={f.activo} onChange={(ev) => setF({ ...f, activo: ev.target.checked })} /> {t("comun.activo")}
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
