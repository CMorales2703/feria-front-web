import { useQuery } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { useAuth } from "../auth/AuthProvider";
import { apiFetch, postJson } from "../../shared/api/client";
import { query } from "../../shared/api/consultas";
import type { Ingreso, Producto } from "../../shared/api/tipos";
import { MensajeError } from "../../shared/ui/Error";
import { fechaCorta, hoy, useGuardar } from "../../shared/ui/hooks";
import { MotivoModal } from "../../shared/ui/MotivoModal";
import { SelectorEmprendimiento } from "../../shared/ui/SelectorEmprendimiento";
import { useT } from "../../shared/i18n";
import { BuscadorProducto } from "../../shared/ui/BuscadorProducto";

// Hoja "Ingreso de STOCK".
export function StockPage() {
  const { puede } = useAuth();
  const { t } = useT();
  const [emp, setEmp] = useState<number>();
  const [anulando, setAnulando] = useState<Ingreso | null>(null);
  const params = { emprendimientoId: emp };
  const { data = [], error } = useQuery({
    queryKey: ["ingresos", params],
    queryFn: () => apiFetch<{ data: Ingreso[] }>(`/stock/ingresos?${query(params)}`).then((r) => r.data),
  });
  const anular = useGuardar(({ id, motivo }: { id: number; motivo: string }) => postJson(`/stock/ingresos/${id}/anular`, { motivo }), [
    ["ingresos"],
    ["productos"],
  ]);

  return (
    <section>
      <h1>{t("stock.titulo")}</h1>
      {puede("stock.ingresar") && <FormularioIngreso />}
      <div className="card form-linea">
        <SelectorEmprendimiento valor={emp} onCambio={setEmp} />
      </div>
      <MensajeError error={error} />
      <div className="card tabla-scroll">
        <table className="tabla">
          <thead>
            <tr>
              <th>{t("comun.fecha")}</th>
              <th>{t("comun.codigo")}</th>
              <th>{t("comun.descripcion")}</th>
              <th>{t("comun.emprendimiento")}</th>
              <th className="num">{t("comun.cantidad")}</th>
              <th>{t("stock.cargo")}</th>
              <th>{t("comun.obs")}</th>
              {puede("stock.anular") && <th />}
            </tr>
          </thead>
          <tbody>
            {data.map((i) => (
              <tr key={i.id} className={i.anulado ? "anulada" : ""}>
                <td>{fechaCorta(i.fecha)}</td>
                <td>{i.producto.codigo}</td>
                <td>{i.producto.descripcion}</td>
                <td>{i.emprendimiento.nombre}</td>
                <td className="num">{i.cantidad}</td>
                <td>{i.cargadoPor}</td>
                <td>{i.anulado ? t("comun.anuladoMotivo", { motivo: i.motivoAnulacion ?? "" }) : (i.observaciones ?? "")}</td>
                {puede("stock.anular") && (
                  <td>
                    {!i.anulado && (
                      <button className="secundario" onClick={() => setAnulando(i)}>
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
      {anulando && (
        <MotivoModal
          titulo={t("stock.anularTitulo")}
          detalle={t("stock.unidades", { codigo: anulando.producto.codigo, n: anulando.cantidad })}
          accion={t("stock.anularAccion")}
          pendiente={anular.isPending}
          error={anular.error}
          onVolver={() => setAnulando(null)}
          onConfirmar={(motivo) => anular.mutate({ id: anulando.id, motivo }, { onSuccess: () => setAnulando(null) })}
        />
      )}
    </section>
  );
}

function FormularioIngreso() {
  const { t } = useT();
  const [producto, setProducto] = useState<Producto | null>(null);
  const [errorLocal, setErrorLocal] = useState<string | null>(null);
  const [cantidad, setCantidad] = useState(1);
  const [fecha, setFecha] = useState(hoy());
  const [observaciones, setObservaciones] = useState("");
  const guardar = useGuardar((d: Record<string, unknown>) => postJson("/stock/ingresos", d), [["ingresos"], ["productos"]]);
  const alEnviar = (e: FormEvent) => {
    e.preventDefault();
    if (!producto) return setErrorLocal(t("stock.elegirProducto"));
    setErrorLocal(null);
    guardar.mutate(
      { codigo: producto.codigo, cantidad, fecha, observaciones: observaciones || null },
      { onSuccess: () => (setProducto(null), setCantidad(1), setObservaciones("")) },
    );
  };
  // Código completo (escaneado o tipeado): se busca entre los productos que el usuario puede ver.
  const porCodigo = async (cod: string) => {
    const r = await apiFetch<{ data: Producto[] }>(`/productos?${query({ q: cod })}`);
    const p = r.data.find((x) => x.codigo === cod);
    if (!p) {
      setErrorLocal(t("stock.noEncontrado", { codigo: cod }));
      return false;
    }
    setErrorLocal(null);
    setProducto(p);
    return true;
  };
  return (
    <form className="card form-linea" onSubmit={alEnviar}>
      {producto ? (
        <div className="producto-elegido">
          <span>
            {t("stock.producto")}
            <strong>
              {producto.codigo} · {producto.descripcion}
            </strong>
            <small className="ayuda">
              {producto.emprendimiento.nombre}
              {producto.stock !== undefined && <> · {t("stock.stockActual", { n: producto.stock })}</>}
            </small>
          </span>
          <button type="button" className="secundario chico" onClick={() => setProducto(null)}>
            {t("stock.cambiar")}
          </button>
        </div>
      ) : (
        <div className="buscador-caja-envoltorio buscador-stock">
          <BuscadorProducto
            id="stock"
            onElegir={(p) => {
              setErrorLocal(null);
              setProducto(p);
              return true;
            }}
            onCodigo={porCodigo}
          />
        </div>
      )}
      <label>
        {t("comun.cantidad")}
        <input type="number" min={1} value={cantidad} onChange={(e) => setCantidad(Math.max(1, Number(e.target.value)))} />
      </label>
      <label>
        {t("comun.fecha")}
        <input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} />
      </label>
      <label>
        {t("comun.observaciones")}
        <input value={observaciones} onChange={(e) => setObservaciones(e.target.value)} maxLength={300} />
      </label>
      <button type="submit" disabled={guardar.isPending}>
        {t("stock.cargar")}
      </button>
      {errorLocal && <p className="error">{errorLocal}</p>}
      <MensajeError error={guardar.error} />
    </form>
  );
}
