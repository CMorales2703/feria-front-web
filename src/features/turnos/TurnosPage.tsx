import { useState } from "react";
import { useAuth } from "../auth/AuthProvider";
import { deleteJson, postJson } from "../../shared/api/client";
import { MensajeError } from "../../shared/ui/Error";
import { fechaCorta, hoy, useGuardar } from "../../shared/ui/hooks";
import { NOMBRE_ESTADO, NOMBRE_TURNO, useSemana, type Inscripcion, type TurnoMT } from "./api";

const DIAS = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];

const moverDias = (fecha: string, n: number) => {
  const d = new Date(`${fecha}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

// Turnero semanal. Cada emprendedor se anota en los días y turnos que puede
// atender la caja; el Pewtun elige un cajero por turno y marca la asistencia.
export function TurnosPage() {
  const { usuario, puede } = useAuth();
  const [fecha, setFecha] = useState(hoy());
  const { data, error, isLoading } = useSemana(fecha);
  const gestiona = puede("turnos.gestionar");
  const seAnota = puede("turnos.anotarse");
  const accion = useGuardar((f: () => Promise<unknown>) => f(), [["turnos"]]);

  const celda = (diaFecha: string, turno: TurnoMT, lista: Inscripcion[]) => {
    const pasado = !!data && diaFecha < data.hoy;
    const mio = lista.find((i) => i.usuario.id === usuario?.id);
    return (
      <div className={`turno-celda ${pasado ? "pasado" : ""}`}>
        <ul>
          {lista.map((i) => (
            <li key={i.id} className={`estado-${i.estado}`}>
              <span>
                {i.usuario.nombre}
                {i.usuario.emprendimiento && <small className="ayuda"> · {i.usuario.emprendimiento}</small>}
              </span>
              <span className="etiqueta">{NOMBRE_ESTADO[i.estado]}</span>
              {gestiona && (
                <span className="acciones-turno">
                  {!pasado && i.estado === "anotado" && (
                    <button className="secundario chico" onClick={() => accion.mutate(() => postJson(`/turnos/${i.id}/asignar`))}>
                      Elegir cajero
                    </button>
                  )}
                  {!pasado && i.estado === "asignado" && (
                    <button className="secundario chico" onClick={() => accion.mutate(() => postJson(`/turnos/${i.id}/desasignar`))}>
                      Quitar
                    </button>
                  )}
                  {diaFecha <= (data?.hoy ?? "") && i.estado !== "anotado" && (
                    <>
                      <button
                        className="secundario chico"
                        disabled={i.estado === "presente"}
                        onClick={() => accion.mutate(() => postJson(`/turnos/${i.id}/asistencia`, { presente: true }))}
                      >
                        Fue
                      </button>
                      <button
                        className="secundario chico"
                        disabled={i.estado === "ausente"}
                        onClick={() => accion.mutate(() => postJson(`/turnos/${i.id}/asistencia`, { presente: false }))}
                      >
                        No fue
                      </button>
                    </>
                  )}
                </span>
              )}
            </li>
          ))}
          {!lista.length && <li className="ayuda">Nadie anotado</li>}
        </ul>
        {seAnota && !pasado && !mio && (
          <button className="chico" onClick={() => accion.mutate(() => postJson("/turnos", { fecha: diaFecha, turno }))}>
            Anotarme
          </button>
        )}
        {seAnota && !pasado && mio?.estado === "anotado" && (
          <button className="secundario chico" onClick={() => accion.mutate(() => deleteJson(`/turnos/${mio.id}`))}>
            Bajarme
          </button>
        )}
      </div>
    );
  };

  return (
    <section>
      <div className="encabezado">
        <h1>Turnero</h1>
      </div>
      <div className="card form-linea">
        <button className="secundario" onClick={() => setFecha(moverDias(data?.desde ?? fecha, -7))}>
          ← Semana anterior
        </button>
        <span>{data ? `Semana del ${fechaCorta(data.desde)} al ${fechaCorta(data.hasta)}` : "…"}</span>
        <button className="secundario" onClick={() => setFecha(moverDias(data?.desde ?? fecha, 7))}>
          Semana siguiente →
        </button>
        <button className="secundario" onClick={() => setFecha(hoy())}>
          Hoy
        </button>
      </div>
      <p className="ayuda">
        {gestiona
          ? "Elegí un cajero por turno entre quienes se anotaron. La asistencia la confirma el cajero al entrar ese día; acá la podés corregir."
          : "Anotate en los turnos que puedas atender la caja. Cuando te elijan como cajero, ese día te vamos a pedir que confirmes que estás en la feria."}
      </p>
      <MensajeError error={error ?? accion.error} />
      {isLoading && <p className="cargando">Cargando…</p>}
      {data && (
        <div className="card tabla-scroll">
          <table className="tabla turnero">
            <thead>
              <tr>
                <th>Día</th>
                <th>{NOMBRE_TURNO.M}</th>
                <th>{NOMBRE_TURNO.T}</th>
              </tr>
            </thead>
            <tbody>
              {data.dias.map((d, i) => (
                <tr key={d.fecha} className={d.fecha === data.hoy ? "hoy" : ""}>
                  <td>
                    <strong>{DIAS[i]}</strong>
                    <br />
                    <small className="ayuda">{fechaCorta(d.fecha)}</small>
                  </td>
                  <td>{celda(d.fecha, "M", d.M)}</td>
                  <td>{celda(d.fecha, "T", d.T)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
