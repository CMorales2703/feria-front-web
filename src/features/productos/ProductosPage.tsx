import { useState, type FormEvent } from "react";
import { useAuth } from "../auth/AuthProvider";
import { patchJson, postJson } from "../../shared/api/client";
import { useProductos } from "../../shared/api/consultas";
import type { Producto } from "../../shared/api/tipos";
import { MensajeError } from "../../shared/ui/Error";
import { centavosAInput, formatCentavos, pesosACentavos } from "../../shared/ui/format";
import { useGuardar } from "../../shared/ui/hooks";
import { SelectorEmprendimiento } from "../../shared/ui/SelectorEmprendimiento";

// Hoja "Stock FINAL": catálogo con código MAP007000123, precio y stock calculado.
export function ProductosPage() {
  const { puede } = useAuth();
  const [q, setQ] = useState("");
  const [emp, setEmp] = useState<number>();
  const [inactivos, setInactivos] = useState(false);
  const [editando, setEditando] = useState<Producto | "nuevo" | null>(null);
  const { data = [], error, isLoading } = useProductos({ q, emprendimientoId: emp, incluirInactivos: inactivos });
  const conStock = data.some((p) => p.stock !== undefined);

  return (
    <section>
      <div className="encabezado">
        <h1>Productos</h1>
        {puede("productos.gestionar") && <button onClick={() => setEditando("nuevo")}>Nuevo producto</button>}
      </div>
      <div className="card form-linea">
        <label>
          Buscar
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Código o descripción" />
        </label>
        <SelectorEmprendimiento valor={emp} onCambio={setEmp} />
        <label className="check">
          <input type="checkbox" checked={inactivos} onChange={(e) => setInactivos(e.target.checked)} /> Ver dados de baja
        </label>
      </div>
      {editando && <FormularioProducto producto={editando === "nuevo" ? null : editando} onCerrar={() => setEditando(null)} />}
      <MensajeError error={error} />
      {isLoading && <p className="cargando">Cargando…</p>}
      <div className="card tabla-scroll">
        <table className="tabla">
          <thead>
            <tr>
              <th>Código</th>
              <th>Descripción</th>
              <th>Emprendedor</th>
              <th className="num">Precio</th>
              {conStock && (
                <>
                  <th className="num">Ingresado</th>
                  <th className="num">Vendido</th>
                  <th className="num">Stock</th>
                </>
              )}
              <th>Fiscalizado</th>
              {puede("productos.gestionar") && <th />}
            </tr>
          </thead>
          <tbody>
            {data.map((p) => (
              <tr key={p.id} className={p.activo ? "" : "anulada"}>
                <td>{p.codigo}</td>
                <td>{p.descripcion}</td>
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
                <td>{p.fiscalizado ? "Sí" : "No"}</td>
                {puede("productos.gestionar") && (
                  <td>
                    <button className="secundario" onClick={() => setEditando(p)}>
                      Editar
                    </button>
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
  const [emp, setEmp] = useState<number | undefined>(producto?.emprendimiento.id);
  const [descripcion, setDescripcion] = useState(producto?.descripcion ?? "");
  const [precio, setPrecio] = useState(centavosAInput(producto?.precioCentavos ?? null));
  const [fiscalizado, setFiscalizado] = useState(producto?.fiscalizado ?? false);
  const [activo, setActivo] = useState(producto?.activo ?? true);
  const [errorLocal, setErrorLocal] = useState<string | null>(null);
  const guardar = useGuardar(
    (datos: Record<string, unknown>) => (producto ? patchJson(`/productos/${producto.id}`, datos) : postJson("/productos", datos)),
    [["productos"]],
  );

  const alEnviar = (e: FormEvent) => {
    e.preventDefault();
    const precioCentavos = pesosACentavos(precio);
    if (precioCentavos === null) return setErrorLocal("Precio inválido");
    setErrorLocal(null);
    const datos = producto
      ? { descripcion, precioCentavos, fiscalizado, activo }
      : { emprendimientoId: emp, descripcion, precioCentavos, fiscalizado };
    guardar.mutate(datos, { onSuccess: onCerrar });
  };

  return (
    <form className="card form" onSubmit={alEnviar}>
      <h2>{producto ? `Editar ${producto.codigo}` : "Nuevo producto"}</h2>
      {!producto && <SelectorEmprendimiento valor={emp} onCambio={setEmp} requerido />}
      {!producto && <p className="ayuda">El código se genera solo: comunidad + emprendedor + número de 6 dígitos (MAP007000123).</p>}
      <label>
        Descripción
        <input value={descripcion} onChange={(e) => setDescripcion(e.target.value)} required maxLength={150} />
      </label>
      <label>
        Precio de venta ($)
        <input value={precio} onChange={(e) => setPrecio(e.target.value)} required inputMode="decimal" />
      </label>
      <label className="check">
        <input type="checkbox" checked={fiscalizado} onChange={(e) => setFiscalizado(e.target.checked)} /> Fiscalizado
      </label>
      {producto && (
        <label className="check">
          <input type="checkbox" checked={activo} onChange={(e) => setActivo(e.target.checked)} /> Activo
        </label>
      )}
      {errorLocal && <p className="error">{errorLocal}</p>}
      <MensajeError error={guardar.error} />
      <div className="acciones">
        <button type="button" className="secundario" onClick={onCerrar}>
          Cancelar
        </button>
        <button type="submit" disabled={guardar.isPending}>
          Guardar
        </button>
      </div>
    </form>
  );
}
