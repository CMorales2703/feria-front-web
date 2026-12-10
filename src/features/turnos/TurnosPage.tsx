import { useQueries } from "@tanstack/react-query";
import { useState } from "react";
import { useAuth } from "../auth/AuthProvider";
import { apiFetch, deleteJson, postJson } from "../../shared/api/client";
import { MensajeError } from "../../shared/ui/Error";
import { fechaCorta, hoy, useGuardar } from "../../shared/ui/hooks";
import { useT, type Clave } from "../../shared/i18n";
import { type Inscripcion, type Semana, type TurnoMT } from "./api";

const DIAS_CORTOS = ["diaCorto.1", "diaCorto.2", "diaCorto.3", "diaCorto.4", "diaCorto.5", "diaCorto.6", "diaCorto.0"] as const;

const moverDias = (fecha: string, n: number) => {
  const d = new Date(`${fecha}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

// Lunes de la semana de una fecha (YYYY-MM-DD).
const lunesDe = (fecha: string) => {
  const d = new Date(`${fecha}T12:00:00Z`);
  return moverDias(fecha, -((d.getUTCDay() + 6) % 7));
};

// Las semanas (lunes) que muestra la grilla de un mes: desde la que tiene el
// día 1 hasta la que tiene el último día.
function semanasDelMes(mes: string) {
  const primero = `${mes}-01`;
  const d = new Date(`${primero}T12:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() + 1, 0);
  const ultimo = d.toISOString().slice(0, 10);
  const lunes: string[] = [];
  for (let l = lunesDe(primero); l <= ultimo; l = moverDias(l, 7)) lunes.push(l);
  return lunes;
}

const moverMes = (mes: string, n: number) => {
  const d = new Date(`${mes}-01T12:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() + n);
  return d.toISOString().slice(0, 7);
};

// Turnero en forma de calendario mensual. Cada día muestra quién atiende la
// caja a la mañana y a la tarde; al tocarlo se abre el detalle para anotarse
// o, el Pewtun, elegir cajero y marcar asistencia. Cada emprendedor se anota en los días y turnos que puede
// atender la caja; el Pewtun elige un cajero por turno y marca la asistencia.
export function TurnosPage() {
  const { usuario, puede } = useAuth();
  const { t } = useT();
  // Por defecto la semana en curso; se puede pasar a ver el mes entero.
  const [vista, setVista] = useState<"semana" | "mes">("semana");
  const [ancla, setAncla] = useState(hoy());
  const mes = ancla.slice(0, 7);
  const [elegido, setElegido] = useState<string | null>(hoy());
  const semanas = vista === "semana" ? [lunesDe(ancla)] : semanasDelMes(mes);
  const mover = (n: number) => setAncla(vista === "semana" ? moverDias(lunesDe(ancla), 7 * n) : `${moverMes(mes, n)}-01`);
  const consultas = useQueries({
    queries: semanas.map((l) => ({ queryKey: ["turnos", "semana", l], queryFn: () => apiFetch<Semana>(`/turnos/semana?fecha=${l}`) })),
  });
  const error = consultas.find((q) => q.error)?.error ?? null;
  const isLoading = consultas.some((q) => q.isLoading);
  const listas = consultas.every((q) => q.data) ? consultas.map((q) => q.data!) : null;
  const data = listas ? { hoy: listas[0]!.hoy, dias: listas.flatMap((x) => x.dias) } : null;
  const diaElegido = data?.dias.find((d) => d.fecha === elegido);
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
        {seAnota && !pasado && !gestiona && mio?.estado === "asignado" && <p className="ayuda">{t("turnero.cancelarAvisar")}</p>}
        {seAnota && !pasado && !mio && !lista.some((i) => i.estado === "asignado" || i.estado === "presente") && (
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

  // Lo que se ve dentro de cada día: el cajero o cuántos se anotaron.
  const resumen = (turno: TurnoMT, lista: Inscripcion[]) => {
    const cajero = lista.find((i) => i.estado !== "anotado");
    const mio = lista.find((i) => i.usuario.id === usuario?.id);
    return (
      <span className={`cal-turno ${cajero ? `estado-${cajero.estado}` : ""} ${mio ? "mio" : ""} ${lista.length ? "" : "vacio"}`}>
        <b className="largo">{turno === "M" ? t("comun.manana") : t("comun.tarde")}</b>
        <b className="corto">{turno === "M" ? t("comun.mananaCorto") : t("comun.tardeCorto")}</b>
        <span className="cal-quien">
          {cajero
            ? cajero.usuario.id === usuario?.id
              ? t("turnero.vos")
              : cajero.usuario.nombre
            : lista.length === 0
              ? ""
              : vista === "semana"
                ? lista.map((i) => (i.usuario.id === usuario?.id ? t("turnero.vos") : i.usuario.nombre)).join(", ")
                : lista.length === 1
                ? t("turnero.anotado1")
                : t("turnero.anotados", { n: lista.length })}
        </span>
      </span>
    );
  };

  const anio = mes.slice(0, 4);
  const numMes = Number(mes.slice(5, 7));

  return (
    <section>
      <div className="encabezado">
        <h1>{t("turnero.titulo")}</h1>
      </div>
      <div className="card cal-barra">
        <div className="selector-vista" role="group" aria-label={t("turnero.vista")}>
          {(["semana", "mes"] as const).map((v) => (
            <button key={v} type="button" className={vista === v ? "" : "secundario"} aria-pressed={vista === v} onClick={() => setVista(v)}>
              {v === "semana" ? t("turnero.vistaSemana") : t("turnero.vistaMes")}
            </button>
          ))}
        </div>
        <button className="secundario" onClick={() => mover(-1)}>
          {vista === "semana" ? t("turnero.semanaAnterior") : t("turnero.mesAnterior")}
        </button>
        <h2>
          {vista === "semana"
            ? t("turnero.semana", { desde: fechaCorta(lunesDe(ancla)), hasta: fechaCorta(moverDias(lunesDe(ancla), 6)) })
            : t("turnero.mesTitulo", { mes: t(`mes.${numMes}` as Clave), anio })}
        </h2>
        <button className="secundario" onClick={() => mover(1)}>
          {vista === "semana" ? t("turnero.semanaSiguiente") : t("turnero.mesSiguiente")}
        </button>
        <button
          className="secundario"
          onClick={() => {
            setAncla(hoy());
            setElegido(hoy());
          }}
        >
          {t("turnero.hoy")}
        </button>
      </div>
      <p className="ayuda">
        {gestiona ? t("turnero.ayudaPewtun") : t("turnero.ayuda")} {t("turnero.elegirDia")}
      </p>
      <MensajeError error={error ?? accion.error} />
      {isLoading && <p className="cargando">{t("comun.cargando")}</p>}
      {data && (
        <div className={`calendario card ${vista === "semana" ? "vista-semana" : ""}`} role="grid">
          {DIAS_CORTOS.map((d) => (
            <div key={d} className="cal-cabecera" role="columnheader">
              {t(d)}
            </div>
          ))}
          {data.dias.map((d) => {
            const fuera = vista === "mes" && d.fecha.slice(0, 7) !== mes;
            const clases = ["cal-dia", fuera ? "fuera" : "", d.fecha === data.hoy ? "hoy" : "", d.fecha === elegido ? "elegido" : "", d.fecha < data.hoy ? "pasado" : ""];
            return (
              <button
                key={d.fecha}
                type="button"
                role="gridcell"
                className={clases.join(" ")}
                aria-pressed={d.fecha === elegido}
                aria-label={t("turnero.abrirDia", { fecha: fechaCorta(d.fecha) })}
                onClick={() => setElegido(d.fecha)}
              >
                <span className="cal-encabezado-dia">
                  <span className="cal-nombre-dia">{t(`dia.${new Date(`${d.fecha}T12:00:00Z`).getUTCDay()}` as Clave)}</span>
                  <span className="cal-numero">{Number(d.fecha.slice(8, 10))}</span>
                </span>
                {resumen("M", d.M)}
                {resumen("T", d.T)}
              </button>
            );
          })}
        </div>
      )}
      {data && diaElegido && (
        <div className="card cal-detalle">
          <div className="encabezado">
            <h2>
              {t("turnero.detalle", {
                dia: t(`dia.${new Date(`${diaElegido.fecha}T12:00:00Z`).getUTCDay()}` as Clave),
                fecha: fechaCorta(diaElegido.fecha),
              })}
            </h2>
            <button className="secundario chico" onClick={() => setElegido(null)}>
              {t("turnero.cerrarDetalle")}
            </button>
          </div>
          <div className="cal-detalle-turnos">
            <div>
              <h3>{t("comun.manana")}</h3>
              {celda(diaElegido.fecha, "M", diaElegido.M)}
            </div>
            <div>
              <h3>{t("comun.tarde")}</h3>
              {celda(diaElegido.fecha, "T", diaElegido.T)}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
