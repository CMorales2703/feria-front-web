import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useAuth } from "../auth/AuthProvider";
import { apiFetch } from "../../shared/api/client";
import { query } from "../../shared/api/consultas";
import type { ConfigComision, LineaVenta, Saldo } from "../../shared/api/tipos";
import { MensajeError } from "../../shared/ui/Error";
import { formatCentavos } from "../../shared/ui/format";
import { fechaCorta, hoy } from "../../shared/ui/hooks";

const lunes = (fecha: string) => {
  const d = new Date(`${fecha}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
};

// Lo que vendió el emprendedor (de sus productos, lo haya cobrado quien sea),
// la comisión de cada período y su saldo. La API solo le devuelve lo suyo.
export function MisVentasPage() {
  const { usuario } = useAuth();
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
      <h1>Mis ventas</h1>
      {usuario?.emprendimiento && (
        <p>
          {usuario.emprendimiento.nombre} ({usuario.emprendimiento.codigo})
        </p>
      )}
      <div className="card form-linea">
        <label>
          Desde
          <input type="date" value={desde} onChange={(e) => setDesde(e.target.value)} />
        </label>
        <label>
          Hasta
          <input type="date" value={hasta} onChange={(e) => setHasta(e.target.value)} />
        </label>
      </div>
      <MensajeError error={saldo.error ?? ventas.error} />
      {s && (
        <div className="tarjetas">
          <div className="card tarjeta">
            <span className="tarjeta-titulo">Total vendido</span>
            <strong className="tarjeta-valor">{formatCentavos(s.ventasTotalCentavos)}</strong>
          </div>
          <div className="card tarjeta">
            <span className="tarjeta-titulo">Efectivo</span>
            <strong className="tarjeta-valor">{formatCentavos(s.ventasEfectivoCentavos)}</strong>
          </div>
          <div className="card tarjeta">
            <span className="tarjeta-titulo">Transferencia</span>
            <strong className="tarjeta-valor">{formatCentavos(s.ventasTransferenciaCentavos)}</strong>
          </div>
          <div className="card tarjeta">
            <span className="tarjeta-titulo">Comisión de la feria</span>
            <strong className="tarjeta-valor">{formatCentavos(s.comisionCentavos)}</strong>
          </div>
          <div className="card tarjeta">
            <span className="tarjeta-titulo">Retiros</span>
            <strong className="tarjeta-valor">{formatCentavos(s.retirosCentavos)}</strong>
          </div>
          <div className="card tarjeta">
            <span className="tarjeta-titulo">Saldo a cobrar</span>
            <strong className={`tarjeta-valor ${s.saldoCentavos < 0 ? "error" : ""}`}>{formatCentavos(s.saldoCentavos)}</strong>
          </div>
        </div>
      )}
      {cfg && (
        <p className="ayuda">
          La comisión es {cfg.comisionCajeroPorcentaje}% en cada {cfg.periodoComision === "mes" ? "mes" : "semana"} en que atendiste la caja y{" "}
          {cfg.comisionGeneralPorcentaje}% en las que no. Saldo = efectivo − comisión − retiros.
        </p>
      )}
      {s && s.periodos.length > 0 && (
        <div className="card tabla-scroll">
          <table className="tabla">
            <thead>
              <tr>
                <th>{cfg?.periodoComision === "mes" ? "Mes" : "Semana"}</th>
                <th className="num">Vendido</th>
                <th>¿Atendiste la caja?</th>
                <th className="num">%</th>
                <th className="num">Comisión</th>
              </tr>
            </thead>
            <tbody>
              {s.periodos.map((p) => (
                <tr key={p.desde}>
                  <td>
                    {fechaCorta(p.desde)} al {fechaCorta(p.hasta)}
                  </td>
                  <td className="num">{formatCentavos(p.ventasCentavos)}</td>
                  <td>{p.fueCajero ? "Sí" : "No"}</td>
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
            Ventas de tus productos · Total {formatCentavos(ventas.data.totalCentavos)}
          </p>
          <table className="tabla">
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Turno</th>
                <th>Pago</th>
                <th>Código</th>
                <th>Producto</th>
                <th className="num">Cant.</th>
                <th className="num">Subtotal</th>
              </tr>
            </thead>
            <tbody>
              {ventas.data.data
                .filter((l) => !l.anulada)
                .map((l, i) => (
                  <tr key={`${l.ventaId}-${l.codigo}-${i}`}>
                    <td>{fechaCorta(l.fecha)}</td>
                    <td>{l.turno === "M" ? "Mañana" : "Tarde"}</td>
                    <td>{l.medioPago === "E" ? "Efectivo" : "Transferencia"}</td>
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
