import { useState } from "react";
import { useAuth } from "../auth/AuthProvider";
import { deleteJson, postJson } from "../../shared/api/client";
import { MensajeError } from "../../shared/ui/Error";
import { fechaCorta, hoy, useGuardar } from "../../shared/ui/hooks";
import { useT } from "../../shared/i18n";
import { useSemana, type Inscripcion, type TurnoMT } from "./api";

const DIAS = ["dia.1", "dia.2", "dia.3", "dia.4", "dia.5", "dia.6", "dia.0"] as const;

const moverDias = (fecha: string, n: number) => {
  const d = new Date(`${fecha}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

// Turnero semanal. Cada emprendedor se anota en los días y turnos que puede
// atender la caja; el Pewtun elige un cajero por turno y marca la asistencia.
export function TurnosPage() {
  const { usuario, puede } = useAuth();
  const { t } = useT();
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
              <span className="etiqueta">{t(`turnero.estado.${i.estado}`)}</span>
              {gestiona && (
                <span className="acciones-turno">
                  {!pasado && i.estado === "anotado" && (
                    <button className="secundario chico" onClick={() => accion.mutate(() => postJson(`/turnos/${i.id}/asignar`))}>
                      {t("turnero.elegir")}
                    </button>
                  )}
                  {!pasado && i.estado === "asignado" && (
                    <button className="secundario chico" onClick={() => accion.mutate(() => postJson(`/turnos/${i.id}/desasignar`))}>
                      {t("turnero.quitar")}
                    </button>
                  )}
                  {diaFecha <= (data?.hoy ?? "") && i.estado !== "anotado" && (
                    <>
                      <button
                        className="secundario chico"
                        disabled={i.estado === "presente"}
                        onClick={() => accion.mutate(() => postJson(`/turnos/${i.id}/asistencia`, { presente: true }))}
                      >
                        {t("turnero.fue")}
                      </button>
                      <button
                        className="secundario chico"
                        disabled={i.estado === "ausente"}
                        onClick={() => accion.mutate(() => postJson(`/turnos/${i.id}/asistencia`, { presente: false }))}
                      >
                        {t("turnero.noFue")}
                      </button>
                    </>
                  )}
                </span>
              )}
            </li>
          ))}
          {!lista.length && <li className="ayuda">{t("turnero.nadie")}</li>}
        </ul>
        {seAnota && !pasado && !mio && (
          <button className="chico" onClick={() => accion.mutate(() => postJson("/turnos", { fecha: diaFecha, turno }))}>
            {t("turnero.anotarme")}
          </button>
        )}
        {seAnota && !pasado && mio?.estado === "anotado" && (
          <button className="secundario chico" onClick={() => accion.mutate(() => deleteJson(`/turnos/${mio.id}`))}>
            {t("turnero.bajarme")}
          </button>
        )}
      </div>
    );
  };

  return (
    <section>
      <div className="encabezado">
        <h1>{t("turnero.titulo")}</h1>
      </div>
      <div className="card form-linea">
        <button className="secundario" onClick={() => setFecha(moverDias(data?.desde ?? fecha, -7))}>
          {t("turnero.semanaAnterior")}
        </button>
        <span>{data ? t("turnero.semana", { desde: fechaCorta(data.desde), hasta: fechaCorta(data.hasta) }) : "…"}</span>
        <button className="secundario" onClick={() => setFecha(moverDias(data?.desde ?? fecha, 7))}>
          {t("turnero.semanaSiguiente")}
        </button>
        <button className="secundario" onClick={() => setFecha(hoy())}>
          {t("turnero.hoy")}
        </button>
      </div>
      <p className="ayuda">
        {gestiona ? t("turnero.ayudaPewtun") : t("turnero.ayuda")}
      </p>
      <MensajeError error={error ?? accion.error} />
      {isLoading && <p className="cargando">{t("comun.cargando")}</p>}
      {data && (
        <div className="card tabla-scroll">
          <table className="tabla turnero">
            <thead>
              <tr>
                <th>{t("turnero.dia")}</th>
                <th>{t("comun.manana")}</th>
                <th>{t("comun.tarde")}</th>
              </tr>
            </thead>
            <tbody>
              {data.dias.map((d, i) => (
                <tr key={d.fecha} className={d.fecha === data.hoy ? "hoy" : ""}>
                  <td>
                    <strong>{t(DIAS[i]!)}</strong>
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
