import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "../../shared/api/client";
import type { VencimientosStock } from "../../shared/api/tipos";
import { MensajeError } from "../../shared/ui/Error";
import { fechaCorta } from "../../shared/ui/hooks";
import { useT } from "../../shared/i18n";

// Productos con stock que vencen en los próximos 30 días (o ya vencidos). La
// API decide qué ve cada uno: Pewtun toda la feria, Lonco sus comunidades, el
// emprendedor solo lo suyo.
export function ProximosAVencer({ propio }: { propio: boolean }) {
  const { t } = useT();
  const { data, error } = useQuery({
    queryKey: ["stock", "vencimientos"],
    queryFn: () => apiFetch<VencimientosStock>("/stock/vencimientos"),
  });
  if (!data) return <MensajeError error={error} />;
  return (
    <div className="card stock-bajo">
      <div className="stock-bajo-encabezado">
        <h2>{t("inicio.porVencer")}</h2>
        <span className="ayuda">{t("inicio.porVencerDias", { n: data.dias })}</span>
      </div>
      {data.data.length === 0 ? (
        <p className="ayuda">{propio ? t("inicio.porVencerNadaPropio") : t("inicio.porVencerNada")}</p>
      ) : (
        <div className="tabla-scroll">
          <table className="tabla">
            <thead>
              <tr>
                <th>{t("comun.codigo")}</th>
                <th>{t("inicio.producto")}</th>
                {!propio && <th>{t("inicio.emprendimiento")}</th>}
                <th>{t("inicio.vence")}</th>
                <th className="num">{t("inicio.columnaStock")}</th>
              </tr>
            </thead>
            <tbody>
              {data.data.map((v) => (
                <tr key={v.producto.id}>
                  <td>{v.producto.codigo}</td>
                  <td>{v.producto.descripcion}</td>
                  {!propio && <td>{v.emprendimiento.nombre}</td>}
                  <td>
                    {fechaCorta(v.vencimiento)}{" "}
                    {v.dias < 0 ? (
                      <span className="etiqueta-agotado">{t("inicio.vencido")}</span>
                    ) : (
                      <span className={v.dias <= 7 ? "etiqueta-pendiente" : "ayuda"}>
                        {v.dias === 0 ? t("inicio.venceHoy") : v.dias === 1 ? t("inicio.falta1Dia") : t("inicio.faltanDias", { n: v.dias })}
                      </span>
                    )}
                  </td>
                  <td className="num">{v.stock}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
