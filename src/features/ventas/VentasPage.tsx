import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useAuth } from "../auth/AuthProvider";
import { apiFetch, postJson } from "../../shared/api/client";
import { query } from "../../shared/api/consultas";
import type { LineaVenta } from "../../shared/api/tipos";
import { MensajeError } from "../../shared/ui/Error";
import { formatCentavos } from "../../shared/ui/format";
import { fechaCorta, hoy, useGuardar } from "../../shared/ui/hooks";
import { MotivoModal } from "../../shared/ui/MotivoModal";
import { SelectorEmprendimiento } from "../../shared/ui/SelectorEmprendimiento";
import { useT } from "../../shared/i18n";

export function VentasPage() {
  const { puede } = useAuth();
  const { t } = useT();
  const [desde, setDesde] = useState(hoy());
  const [hasta, setHasta] = useState(hoy());
  const [emp, setEmp] = useState<number>();
  const [anuladas, setAnuladas] = useState(false);
  const [anulando, setAnulando] = useState<number | null>(null);

  const params = { desde, hasta, emprendimientoId: emp, incluirAnuladas: anuladas };
  const { data, error, isLoading } = useQuery({
    queryKey: ["ventas", params],
    queryFn: () => apiFetch<{ data: LineaVenta[]; totalCentavos: number }>(`/ventas?${query(params)}`),
  });
  const anular = useGuardar(({ id, motivo }: { id: number; motivo: string }) => postJson(`/ventas/${id}/anular`, { motivo }), [["ventas"], ["productos"]]);

  return (
    <section>
      <h1>{t("ventas.titulo")}</h1>
      <div className="card form-linea">
        <label>
          {t("comun.desde")}
          <input type="date" value={desde} onChange={(e) => setDesde(e.target.value)} />
        </label>
        <label>
          {t("comun.hasta")}
          <input type="date" value={hasta} onChange={(e) => setHasta(e.target.value)} />
        </label>
        <SelectorEmprendimiento valor={emp} onCambio={setEmp} />
        <label className="check">
          <input type="checkbox" checked={anuladas} onChange={(e) => setAnuladas(e.target.checked)} /> {t("ventas.verAnuladas")}
        </label>
      </div>
      <MensajeError error={error} />
      {isLoading && <p className="cargando">{t("comun.cargando")}</p>}
      {data && (
        <div className="card tabla-scroll">
          <p className="resumen">
            {t("ventas.resumen", { n: data.data.length, total: formatCentavos(data.totalCentavos) })}
          </p>
          <table className="tabla">
            <thead>
              <tr>
                <th>#</th>
                <th>{t("comun.fecha")}</th>
                <th>{t("comun.turno")}</th>
                <th>{t("comun.pago")}</th>
                <th>{t("comun.codigo")}</th>
                <th>{t("comun.descripcion")}</th>
                <th>{t("comun.emprendimiento")}</th>
                <th className="num">{t("comun.cant")}</th>
                <th className="num">{t("comun.unitario")}</th>
                <th className="num">{t("comun.total")}</th>
                <th>{t("comun.cliente")}</th>
                <th>{t("comun.obs")}</th>
                {puede("ventas.anular") && <th />}
              </tr>
            </thead>
            <tbody>
              {data.data.map((l, i) => (
                <tr key={`${l.ventaId}-${l.codigo}-${i}`} className={l.anulada ? "anulada" : ""}>
                  <td>{l.ventaId}</td>
                  <td>{fechaCorta(l.fecha)}</td>
                  <td>{l.turno === "M" ? t("comun.manana") : t("comun.tarde")}</td>
                  <td>{l.medioPago === "E" ? t("comun.efectivo") : t("comun.transfCorto")}</td>
                  <td>{l.codigo}</td>
                  <td>{l.descripcion}</td>
                  <td>{l.emprendimiento.nombre}</td>
                  <td className="num">{l.cantidad}</td>
                  <td className="num">{formatCentavos(l.precioUnitarioCentavos)}</td>
                  <td className="num">{formatCentavos(l.subtotalCentavos)}</td>
                  <td>{l.tipoCliente === "turista" ? t("caja.turista") : l.tipoCliente === "residente" ? t("caja.residente") : ""}</td>
                  <td>{l.anulada ? t("comun.anulada") : (l.observaciones ?? "")}</td>
                  {puede("ventas.anular") && (
                    <td>
                      {!l.anulada && (i === 0 || data.data[i - 1]!.ventaId !== l.ventaId) && (
                        <button type="button" className="secundario" onClick={() => setAnulando(l.ventaId)}>
                          {t("comun.anular")}
                        </button>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {anulando !== null && (
        <MotivoModal
          titulo={t("ventas.anularTitulo", { id: anulando })}
          detalle={t("ventas.anularDetalle")}
          accion={t("ventas.anularAccion")}
          pendiente={anular.isPending}
          error={anular.error}
          onVolver={() => setAnulando(null)}
          onConfirmar={(motivo) => anular.mutate({ id: anulando, motivo }, { onSuccess: () => setAnulando(null) })}
        />
      )}
    </section>
  );
}
