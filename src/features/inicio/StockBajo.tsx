import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState, type FormEvent } from "react";
import { apiFetch, putJson } from "../../shared/api/client";
import type { AlertasStock } from "../../shared/api/tipos";
import { MensajeError } from "../../shared/ui/Error";
import { useT } from "../../shared/i18n";

// Productos por quedarse sin stock. La API decide qué ve cada uno: Pewtun toda
// la feria, Lonco sus comunidades, el emprendedor solo lo suyo.
export function StockBajo() {
  const { t } = useT();
  const { data, error } = useQuery({
    queryKey: ["stock", "alertas"],
    queryFn: () => apiFetch<AlertasStock>("/stock/alertas"),
  });
  if (!data) return <MensajeError error={error} />;
  const propio = data.avisoPropio !== null;
  return (
    <div className="card stock-bajo">
      <div className="stock-bajo-encabezado">
        <h2>{t("inicio.stockBajo")}</h2>
        {propio && <AvisoPropio valor={data.avisoPropio!} />}
      </div>
      {data.data.length === 0 ? (
        <p className="ayuda">{propio ? t("inicio.stockBajoNadaPropio") : t("inicio.stockBajoNada")}</p>
      ) : (
        <div className="tabla-scroll">
          <table className="tabla">
            <thead>
              <tr>
                <th>{t("comun.codigo")}</th>
                <th>{t("inicio.producto")}</th>
                {!propio && <th>{t("inicio.emprendimiento")}</th>}
                <th className="num">{t("inicio.columnaStock")}</th>
                {!propio && <th className="num">{t("inicio.avisoCorto")}</th>}
              </tr>
            </thead>
            <tbody>
              {data.data.map((a) => (
                <tr key={a.producto.id} className={a.stock <= 0 ? "fila-agotada" : undefined}>
                  <td>{a.producto.codigo}</td>
                  <td>{a.producto.descripcion}</td>
                  {!propio && <td>{a.emprendimiento.nombre}</td>}
                  <td className="num">
                    {a.stock <= 0 ? <span className="etiqueta-agotado">{t("inicio.agotado")}</span> : a.stock}
                  </td>
                  {!propio && <td className="num">{a.aviso}</td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// El emprendedor elige desde qué cantidad avisarle.
function AvisoPropio({ valor }: { valor: number }) {
  const { t } = useT();
  const cliente = useQueryClient();
  const [texto, setTexto] = useState(String(valor));
  useEffect(() => setTexto(String(valor)), [valor]);
  const guardar = useMutation({
    mutationFn: (stockAviso: number) => putJson<void>("/stock/aviso", { stockAviso }),
    onSuccess: () => cliente.invalidateQueries({ queryKey: ["stock", "alertas"] }),
  });
  const numero = Number(texto);
  const valido = texto !== "" && Number.isInteger(numero) && numero >= 0 && numero <= 10000;
  const enviar = (e: FormEvent) => {
    e.preventDefault();
    if (valido && numero !== valor) guardar.mutate(numero);
  };
  return (
    <form className="aviso-propio" onSubmit={enviar}>
      <label htmlFor="stock-aviso">{t("inicio.avisarDesde")}</label>
      <input
        id="stock-aviso"
        type="number"
        inputMode="numeric"
        min={0}
        max={10000}
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
      />
      <span>{t("inicio.unidades")}</span>
      <button type="submit" disabled={!valido || numero === valor || guardar.isPending}>
        {t("comun.guardar")}
      </button>
      <MensajeError error={guardar.error} />
    </form>
  );
}
