import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { apiFetch } from "../../shared/api/client";
import { query } from "../../shared/api/consultas";
import type { ConfigComision, Saldo } from "../../shared/api/tipos";
import { MensajeError } from "../../shared/ui/Error";
import { formatCentavos } from "../../shared/ui/format";

// Hoja "Saldo por EMPRENDEDOR":
//   saldo = ventas en efectivo − comisión − retiros
// La comisión es 2% en los períodos en que el emprendedor atendió la caja y 5% en los que no.
export function SaldosPage() {
  const [desde, setDesde] = useState("");
  const [hasta, setHasta] = useState("");
  const params = { desde, hasta };
  const { data, error } = useQuery({
    queryKey: ["saldos", params],
    queryFn: () => apiFetch<{ configuracion: ConfigComision; data: Saldo[] }>(`/saldos?${query(params)}`),
  });
  const suma = (k: keyof Omit<Saldo, "emprendimiento" | "periodos">) => (data?.data ?? []).reduce((s, x) => s + x[k], 0);

  return (
    <section>
      <h1>Saldos por emprendedor</h1>
      <div className="card form-linea">
        <label>
          Desde
          <input type="date" value={desde} onChange={(e) => setDesde(e.target.value)} />
        </label>
        <label>
          Hasta
          <input type="date" value={hasta} onChange={(e) => setHasta(e.target.value)} />
        </label>
        {data && (
          <p className="resumen">
            Comisión: {data.configuracion.comisionCajeroPorcentaje}% si atendió la caja, {data.configuracion.comisionGeneralPorcentaje}% si no (
            {data.configuracion.periodoComision === "mes" ? "por mes" : "por semana"})
          </p>
        )}
      </div>
      <p className="ayuda">Saldo = ventas en efectivo − comisión − retiros. Las transferencias no pasan por la caja.</p>
      <MensajeError error={error} />
      {data && (
        <div className="card tabla-scroll">
          <table className="tabla">
            <thead>
              <tr>
                <th>Código</th>
                <th>Emprendimiento</th>
                <th className="num">Ventas</th>
                <th className="num">Transferencia</th>
                <th className="num">Efectivo</th>
                <th className="num">Comisión</th>
                <th className="num">Retiros</th>
                <th className="num">Saldo</th>
                <th className="num">Ingresados</th>
                <th className="num">Vendidos</th>
              </tr>
            </thead>
            <tbody>
              {data.data.map((s) => (
                <tr key={s.emprendimiento.id}>
                  <td>{s.emprendimiento.codigo}</td>
                  <td>{s.emprendimiento.nombre}</td>
                  <td className="num">{formatCentavos(s.ventasTotalCentavos)}</td>
                  <td className="num">{formatCentavos(s.ventasTransferenciaCentavos)}</td>
                  <td className="num">{formatCentavos(s.ventasEfectivoCentavos)}</td>
                  <td className="num" title={s.periodos.map((p) => `${p.desde}: ${p.porcentaje}%${p.fueCajero ? " (cajero)" : ""}`).join("\n")}>
                    {formatCentavos(s.comisionCentavos)}
                  </td>
                  <td className="num">{formatCentavos(s.retirosCentavos)}</td>
                  <td className={`num ${s.saldoCentavos < 0 ? "error" : ""}`}>
                    <strong>{formatCentavos(s.saldoCentavos)}</strong>
                  </td>
                  <td className="num">{s.unidadesIngresadas}</td>
                  <td className="num">{s.unidadesVendidas}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <th colSpan={2}>Totales</th>
                <th className="num">{formatCentavos(suma("ventasTotalCentavos"))}</th>
                <th className="num">{formatCentavos(suma("ventasTransferenciaCentavos"))}</th>
                <th className="num">{formatCentavos(suma("ventasEfectivoCentavos"))}</th>
                <th className="num">{formatCentavos(suma("comisionCentavos"))}</th>
                <th className="num">{formatCentavos(suma("retirosCentavos"))}</th>
                <th className="num">{formatCentavos(suma("saldoCentavos"))}</th>
                <th className="num">{suma("unidadesIngresadas")}</th>
                <th className="num">{suma("unidadesVendidas")}</th>
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </section>
  );
}
