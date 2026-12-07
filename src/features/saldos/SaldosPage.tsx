import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { apiFetch } from "../../shared/api/client";
import { query } from "../../shared/api/consultas";
import type { ConfigComision, Saldo } from "../../shared/api/tipos";
import { MensajeError } from "../../shared/ui/Error";
import { formatCentavos } from "../../shared/ui/format";
import { useT } from "../../shared/i18n";

// Hoja "Saldo por EMPRENDEDOR":
//   saldo = ventas en efectivo − comisión − retiros
// La comisión es 2% en los períodos en que el emprendedor atendió la caja y 5% en los que no.
export function SaldosPage() {
  const { t } = useT();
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
      <h1>{t("saldos.titulo")}</h1>
      <div className="card form-linea">
        <label>
          {t("comun.desde")}
          <input type="date" value={desde} onChange={(e) => setDesde(e.target.value)} />
        </label>
        <label>
          {t("comun.hasta")}
          <input type="date" value={hasta} onChange={(e) => setHasta(e.target.value)} />
        </label>
        {data && (
          <p className="resumen">
            {t("saldos.comision", {
              cajero: data.configuracion.comisionCajeroPorcentaje,
              general: data.configuracion.comisionGeneralPorcentaje,
              periodo: data.configuracion.periodoComision === "mes" ? t("saldos.porMes") : t("saldos.porSemana"),
            })}
          </p>
        )}
      </div>
      <p className="ayuda">{t("saldos.ayuda")}</p>
      <MensajeError error={error} />
      {data && (
        <div className="card tabla-scroll">
          <table className="tabla">
            <thead>
              <tr>
                <th>{t("comun.codigo")}</th>
                <th>{t("comun.emprendimiento")}</th>
                <th className="num">{t("comun.ventas")}</th>
                <th className="num">{t("comun.transferencia")}</th>
                <th className="num">{t("comun.efectivo")}</th>
                <th className="num">{t("comun.comision")}</th>
                <th className="num">{t("comun.retiros")}</th>
                <th className="num">{t("comun.saldo")}</th>
                <th className="num">{t("saldos.ingresados")}</th>
                <th className="num">{t("saldos.vendidos")}</th>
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
                  <td className="num" title={s.periodos.map((p) => `${p.desde}: ${p.porcentaje}%${p.fueCajero ? t("saldos.cajero") : ""}`).join("\n")}>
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
                <th colSpan={2}>{t("comun.totales")}</th>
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
