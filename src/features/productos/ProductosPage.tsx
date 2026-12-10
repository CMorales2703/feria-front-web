import { useState, type FormEvent } from "react";
import { useAuth } from "../auth/AuthProvider";
import { patchJson, postJson } from "../../shared/api/client";
import { useProductos } from "../../shared/api/consultas";
import type { Producto } from "../../shared/api/tipos";
import { MensajeError } from "../../shared/ui/Error";
import { centavosAInput, formatCentavos, pesosACentavos } from "../../shared/ui/format";
import { fechaCorta, useGuardar } from "../../shared/ui/hooks";
import { FiscalizarModal } from "./FiscalizarModal";
import { SelectorEmprendimiento } from "../../shared/ui/SelectorEmprendimiento";
import { useT } from "../../shared/i18n";

// Hoja "Stock FINAL": catálogo con código MAP007000123, precio y stock calculado.
export function ProductosPage() {
  const { puede } = useAuth();
  const { t } = useT();
  const [q, setQ] = useState("");
  const [emp, setEmp] = useState<number>();
  const [inactivos, setInactivos] = useState(false);
  const [editando, setEditando] = useState<Producto | "nuevo" | null>(null);
  const [fiscalizando, setFiscalizando] = useState<Producto | null>(null);
  const fiscaliza = puede("productos.fiscalizar");
  const { data = [], error, isLoading } = useProductos({ q, emprendimientoId: emp, incluirInactivos: inactivos });
  const conStock = data.some((p) => p.stock !== undefined);

  return (
    <section>
      <div className="encabezado">
        <h1>{t("productos.titulo")}</h1>
        {puede("productos.gestionar") && <button onClick={() => setEditando("nuevo")}>{t("productos.nuevo")}</button>}
      </div>
      <div className="card form-linea">
        <label>
          {t("comun.buscar")}
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("productos.buscarAyuda")} />
        </label>
        <SelectorEmprendimiento valor={emp} onCambio={setEmp} />
        <label className="check">
          <input type="checkbox" checked={inactivos} onChange={(e) => setInactivos(e.target.checked)} /> {t("productos.verBaja")}
        </label>
      </div>
      {fiscalizando && <FiscalizarModal producto={fiscalizando} onCerrar={() => setFiscalizando(null)} />}
      {editando && <FormularioProducto producto={editando === "nuevo" ? null : editando} onCerrar={() => setEditando(null)} />}
      <MensajeError error={error} />
      {isLoading && <p className="cargando">{t("comun.cargando")}</p>}
      <div className="card tabla-scroll">
        <table className="tabla tabla-productos">
          <thead>
            <tr>
              <th>{t("comun.codigo")}</th>
              <th>{t("comun.descripcion")}</th>
              <th>{t("comun.emprendedor")}</th>
              <th className="num">{t("productos.precio")}</th>
              {conStock && (
                <>
                  <th className="num">{t("productos.ingresado")}</th>
                  <th className="num">{t("productos.vendido")}</th>
                  <th className="num">{t("productos.stock")}</th>
                </>
              )}
              <th>{t("productos.fiscalizado")}</th>
              {(puede("productos.gestionar") || fiscaliza) && <th />}
            </tr>
          </thead>
          <tbody>
            {data.map((p) => (
              <tr key={p.id} className={p.activo ? "" : "anulada"}>
                <td>{p.codigo}</td>
                <td>
                  {p.descripcion}
                  {(p.artesanal || p.llevaVencimiento) && (
                    <span className="chips-producto">
                      {p.artesanal && <span className="chip">{t("productos.artesanal")}</span>}
                      {p.llevaVencimiento && p.vencimiento && (
                        <span className="chip">{t("productos.venceEl", { fecha: fechaCorta(p.vencimiento) })}</span>
                      )}
                    </span>
                  )}
                </td>
                <td>
                  {p.emprendimiento.nombre}
                  <small className="ayuda" style={{ display: "block" }}>
                    {p.comunidad.nombre}
                  </small>
                </td>
                <td className="num">{formatCentavos(p.precioCentavos)}</td>
                {conStock && (
                  <>
                    <td className="num">{p.ingresado}</td>
                    <td className="num">{p.vendido}</td>
                    <td className={`num ${(p.stock ?? 0) <= 0 ? "error" : ""}`}>{p.stock}</td>
                  </>
                )}
                <td>
                  {p.fiscalizado ? (
                    <span title={p.fiscalizadoPor ? t("productos.fiscalizadoPor", { nombre: p.fiscalizadoPor }) : undefined}>
                      {t("comun.si")}
                    </span>
                  ) : (
                    <span className="etiqueta-pendiente">{t("productos.sinFiscalizar")}</span>
                  )}
                </td>
                {(puede("productos.gestionar") || fiscaliza) && (
                  <td className="acciones">
                    {puede("productos.gestionar") && (
                      <button className="secundario chico" onClick={() => setEditando(p)}>
                        {t("comun.editar")}
                      </button>
                    )}
                    {fiscaliza && p.activo && (
                      <button className="secundario chico" onClick={() => setFiscalizando(p)}>
                        {p.fiscalizado ? t("productos.quitarFiscalizacion") : t("productos.fiscalizar")}
                      </button>
                    )}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function FormularioProducto({ producto, onCerrar }: { producto: Producto | null; onCerrar: () => void }) {
  const { t } = useT();
  const [emp, setEmp] = useState<number | undefined>(producto?.emprendimiento.id);
  const [descripcion, setDescripcion] = useState(producto?.descripcion ?? "");
  const [precio, setPrecio] = useState(centavosAInput(producto?.precioCentavos ?? null));
  const [artesanal, setArtesanal] = useState(producto?.artesanal ?? false);
  const [llevaVencimiento, setLlevaVencimiento] = useState(producto?.llevaVencimiento ?? false);
  const [vencimiento, setVencimiento] = useState(producto?.vencimiento ?? "");
  const [activo, setActivo] = useState(producto?.activo ?? true);
  const [errorLocal, setErrorLocal] = useState<string | null>(null);
  const guardar = useGuardar(
    (datos: Record<string, unknown>) => (producto ? patchJson(`/productos/${producto.id}`, datos) : postJson("/productos", datos)),
    [["productos"]],
  );

  const alEnviar = (e: FormEvent) => {
    e.preventDefault();
    const precioCentavos = pesosACentavos(precio);
    if (precioCentavos === null) return setErrorLocal(t("productos.precioInvalido"));
    if (llevaVencimiento && !vencimiento) return setErrorLocal(t("productos.faltaVencimiento"));
    setErrorLocal(null);
    const comunes = { descripcion, precioCentavos, artesanal, llevaVencimiento, vencimiento: llevaVencimiento ? vencimiento : null };
    const datos = producto ? { ...comunes, activo } : { emprendimientoId: emp, ...comunes };
    guardar.mutate(datos, { onSuccess: onCerrar });
  };

  return (
    <form className="card form" onSubmit={alEnviar}>
      <h2>{producto ? t("productos.editar", { codigo: producto.codigo }) : t("productos.nuevo")}</h2>
      {!producto && <SelectorEmprendimiento valor={emp} onCambio={setEmp} requerido />}
      {!producto && <p className="ayuda">{t("productos.codigoAyuda")}</p>}
      <label>
        {t("comun.descripcion")}
        <input value={descripcion} onChange={(e) => setDescripcion(e.target.value)} required maxLength={150} />
      </label>
      <label>
        {t("productos.precioVenta")}
        <input value={precio} onChange={(e) => setPrecio(e.target.value)} required inputMode="decimal" />
      </label>
      <label className="check">
        <input type="checkbox" checked={artesanal} onChange={(e) => setArtesanal(e.target.checked)} /> {t("productos.artesanal")}
      </label>
      <label className="check">
        <input type="checkbox" checked={llevaVencimiento} onChange={(e) => setLlevaVencimiento(e.target.checked)} />{" "}
        {t("productos.llevaVencimiento")}
      </label>
      {llevaVencimiento && (
        <label>
          {t("productos.fechaVencimiento")}
          <input type="date" value={vencimiento} onChange={(e) => setVencimiento(e.target.value)} required />
        </label>
      )}
      {producto?.fiscalizado && llevaVencimiento && vencimiento !== (producto.vencimiento ?? "") && (
        <p className="ayuda">{t("productos.refiscalizar")}</p>
      )}
      {producto && (
        <label className="check">
          <input type="checkbox" checked={activo} onChange={(e) => setActivo(e.target.checked)} /> {t("comun.activo")}
        </label>
      )}
      {errorLocal && <p className="error">{errorLocal}</p>}
      <MensajeError error={guardar.error} />
      <div className="acciones">
        <button type="button" className="secundario" onClick={onCerrar}>
          {t("comun.cancelar")}
        </button>
        <button type="submit" disabled={guardar.isPending}>
          {t("comun.guardar")}
        </button>
      </div>
    </form>
  );
}
