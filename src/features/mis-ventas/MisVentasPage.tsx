import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useAuth } from "../auth/AuthProvider";
import { apiFetch } from "../../shared/api/client";
import { query } from "../../shared/api/consultas";
import type { ConfigComision, LineaVenta, Saldo } from "../../shared/api/tipos";
import { MensajeError } from "../../shared/ui/Error";
import { formatCentavos } from "../../shared/ui/format";
import { fechaCorta, hoy } from "../../shared/ui/hooks";
import { useT } from "../../shared/i18n";

const lunes = (fecha: string) => {
  const d = new Date(`${fecha}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
};

// Lo que vendió el emprendedor (de sus productos, lo haya cobrado quien sea),
// la comisión de cada período y su saldo. La API solo le devuelve lo suyo.
export function MisVentasPage() {
  const { usuario } = useAuth();
  const { t } = useT();
  const [desde, setDesde] = useState(lunes(hoy()));
  const [hasta, setHasta] = useState(hoy());
  const params = { desde, hasta };
  const saldo = useQuery({
    queryKey: ["saldos", params],
    queryFn: () => apiFetch<{ configuracion: ConfigComision; data: Saldo[] }>(`/saldos?${query(params)}`),
  });
  const ventas = useQuery({
    queryKey: ["ventas", params],
    queryFn: () => apiFetch<{ data: LineaVenta[]; totalCentavos: number }>(`/ventas?${query(params)}`),
  });
  const s = saldo.data?.data[0];
  const cfg = saldo.data?.configuracion;

  return (
    <section>
      <h1>{t("misVentas.titulo")}</h1>
      {usuario?.emprendimiento && (
        <p>
          {usuario.emprendimiento.nombre} ({usuario.emprendimiento.codigo})
        </p>
      )}
      <div className="card form-linea">
        <label>
          {t("comun.desde")}
          <input type="date" value={desde} onChange={(e) => setDesde(e.target.value)} />
        </label>
        <label>
          {t("comun.hasta")}
          <input type="date" value={hasta} onChange={(e) => setHasta(e.target.value)} />
        </label>
      </div>
      <MensajeError error={saldo.error ?? ventas.error} />
      {s && (
        <div className="tarjetas">
          <div className="card tarjeta">
            <span className="tarjeta-titulo">{t("misVentas.total")}</span>
            <strong className="tarjeta-valor">{formatCentavos(s.ventasTotalCentavos)}</strong>
          </div>
          <div className="card tarjeta">
            <span className="tarjeta-titulo">{t("misVentas.efectivo")}</span>
            <strong className="tarjeta-valor">{formatCentavos(s.ventasEfectivoCentavos)}</strong>
          </div>
          <div className="card tarjeta">
            <span className="tarjeta-titulo">{t("misVentas.transferencia")}</span>
            <strong className="tarjeta-valor">{formatCentavos(s.ventasTransferenciaCentavos)}</strong>
          </div>
          <div className="card tarjeta">
            <span className="tarjeta-titulo">{t("misVentas.comision")}</span>
            <strong className="tarjeta-valor">{formatCentavos(s.comisionCentavos)}</strong>
          </div>
          <div className="card tarjeta">
            <span className="tarjeta-titulo">{t("misVentas.retiros")}</span>
            <strong className="tarjeta-valor">{formatCentavos(s.retirosCentavos)}</strong>
          </div>
          <div className="card tarjeta">
            <span className="tarjeta-titulo">{t("misVentas.saldo")}</span>
            <strong className={`tarjeta-valor ${s.saldoCentavos < 0 ? "error" : ""}`}>{formatCentavos(s.saldoCentavos)}</strong>
          </div>
        </div>
      )}
      {cfg && (
        <p className="ayuda">
          {t("misVentas.explicacion", {
            cajero: cfg.comisionCajeroPorcentaje,
            general: cfg.comisionGeneralPorcentaje,
            periodo: t(cfg.periodoComision === "mes" ? "misVentas.mes" : "misVentas.semana"),
          })}
        </p>
      )}
      {s && s.periodos.length > 0 && (
        <div className="card tabla-scroll">
          <table className="tabla">
            <thead>
              <tr>
                <th>{t(cfg?.periodoComision === "mes" ? "misVentas.colMes" : "misVentas.colSemana")}</th>
                <th className="num">{t("misVentas.vendido")}</th>
                <th>{t("misVentas.fueCajero")}</th>
                <th className="num">%</th>
                <th className="num">{t("misVentas.comision")}</th>
              </tr>
            </thead>
            <tbody>
              {s.periodos.map((p) => (
                <tr key={p.desde}>
                  <td>{t("misVentas.periodo", { desde: fechaCorta(p.desde), hasta: fechaCorta(p.hasta) })}</td>
                  <td className="num">{formatCentavos(p.ventasCentavos)}</td>
                  <td>{t(p.fueCajero ? "comun.si" : "comun.no")}</td>
                  <td className="num">{p.porcentaje}%</td>
                  <td className="num">{formatCentavos(p.comisionCentavos)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {ventas.data && (
        <div className="card tabla-scroll">
          <p className="resumen">
            {t("misVentas.lista", { total: formatCentavos(ventas.data.totalCentavos) })}
          </p>
          <table className="tabla">
            <thead>
              <tr>
                <th>{t("misVentas.fecha")}</th>
                <th>{t("misVentas.turno")}</th>
                <th>{t("misVentas.pago")}</th>
                <th>{t("misVentas.codigo")}</th>
                <th>{t("misVentas.producto")}</th>
                <th className="num">{t("misVentas.cantidad")}</th>
                <th className="num">{t("misVentas.subtotal")}</th>
              </tr>
            </thead>
            <tbody>
              {ventas.data.data
                .filter((l) => !l.anulada)
                .map((l, i) => (
                  <tr key={`${l.ventaId}-${l.codigo}-${i}`}>
                    <td>{fechaCorta(l.fecha)}</td>
                    <td>{t(l.turno === "M" ? "comun.manana" : "comun.tarde")}</td>
                    <td>{t(l.medioPago === "E" ? "misVentas.efectivo" : "misVentas.transferencia")}</td>
                    <td>{l.codigo}</td>
                    <td>{l.descripcion}</td>
                    <td className="num">{l.cantidad}</td>
                    <td className="num">{formatCentavos(l.subtotalCentavos)}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
