import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { ApiError, apiFetch, postJson } from "../../shared/api/client";
import type { Producto } from "../../shared/api/tipos";
import { MensajeError } from "../../shared/ui/Error";
import { formatCentavos } from "../../shared/ui/format";

// Hoja "Ventas" de la planilla, pero como caja: se escribe (o escanea) el
// código, se arma la venta y se confirma. Precio y total los calcula la API.

type Linea = { producto: Producto; cantidad: number };

export function CajaPage() {
  const qc = useQueryClient();
  const [codigo, setCodigo] = useState("");
  const [cantidad, setCantidad] = useState(1);
  const [lineas, setLineas] = useState<Linea[]>([]);
  const [medioPago, setMedioPago] = useState<"E" | "T">("E");
  const [tipoCliente, setTipoCliente] = useState<"" | "turista" | "residente">("");
  const [observaciones, setObservaciones] = useState("");
  const [errorCodigo, setErrorCodigo] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);

  const vender = useMutation({
    mutationFn: () =>
      postJson<{ id: number; totalCentavos: number }>("/ventas", {
        medioPago,
        tipoCliente: tipoCliente || null,
        observaciones: observaciones || null,
        items: lineas.map((l) => ({ codigo: l.producto.codigo, cantidad: l.cantidad })),
      }),
    onSuccess: (v) => {
      setOk(`Venta #${v.id} registrada: ${formatCentavos(v.totalCentavos)}`);
      setLineas([]);
      setObservaciones("");
      setTipoCliente("");
      void qc.invalidateQueries({ queryKey: ["productos"] });
      void qc.invalidateQueries({ queryKey: ["ventas"] });
    },
  });

  const agregar = async (e: FormEvent) => {
    e.preventDefault();
    setErrorCodigo(null);
    setOk(null);
    const cod = codigo.trim().toUpperCase();
    if (!/^[A-Z]{3}\d{5}$/.test(cod)) return setErrorCodigo("El código son 3 letras y 5 números (ej: ABC00001)");
    try {
      const p = await apiFetch<Producto>(`/productos/codigo/${cod}`);
      const yaHay = lineas.find((l) => l.producto.id === p.id)?.cantidad ?? 0;
      if (p.stock !== undefined && yaHay + cantidad > p.stock) {
        return setErrorCodigo(`Stock insuficiente: quedan ${p.stock}`);
      }
      setLineas((ls) =>
        yaHay ? ls.map((l) => (l.producto.id === p.id ? { ...l, cantidad: l.cantidad + cantidad } : l)) : [...ls, { producto: p, cantidad }],
      );
      setCodigo("");
      setCantidad(1);
    } catch (err) {
      setErrorCodigo(err instanceof ApiError ? err.message : "No se pudo buscar el producto");
    }
  };

  const total = lineas.reduce((s, l) => s + l.producto.precioCentavos * l.cantidad, 0);

  return (
    <section className="caja">
      <h1>Caja</h1>
      <form className="card form-linea" onSubmit={(e) => void agregar(e)}>
        <label>
          Código
          <input value={codigo} onChange={(e) => setCodigo(e.target.value)} placeholder="ABC00001" autoFocus autoCapitalize="characters" maxLength={8} />
        </label>
        <label>
          Cantidad
          <input type="number" min={1} max={1000} value={cantidad} onChange={(e) => setCantidad(Math.max(1, Number(e.target.value)))} />
        </label>
        <button type="submit">Agregar</button>
        <p className="error lugar-error" role="alert">
          {errorCodigo}
        </p>
      </form>

      {lineas.length > 0 && (
        <div className="card">
          <table className="tabla">
            <thead>
              <tr>
                <th>Código</th>
                <th>Producto</th>
                <th>Emprendimiento</th>
                <th className="num">Cant.</th>
                <th className="num">Precio</th>
                <th className="num">Subtotal</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {lineas.map((l) => (
                <tr key={l.producto.id}>
                  <td>{l.producto.codigo}</td>
                  <td>{l.producto.descripcion}</td>
                  <td>{l.producto.emprendimiento.nombre}</td>
                  <td className="num">{l.cantidad}</td>
                  <td className="num">{formatCentavos(l.producto.precioCentavos)}</td>
                  <td className="num">{formatCentavos(l.producto.precioCentavos * l.cantidad)}</td>
                  <td>
                    <button type="button" className="secundario" onClick={() => setLineas((ls) => ls.filter((x) => x !== l))}>
                      Quitar
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="form-linea">
            <label>
              Pago
              <select value={medioPago} onChange={(e) => setMedioPago(e.target.value as "E" | "T")}>
                <option value="E">Efectivo</option>
                <option value="T">Transferencia</option>
              </select>
            </label>
            <label>
              Cliente
              <select value={tipoCliente} onChange={(e) => setTipoCliente(e.target.value as typeof tipoCliente)}>
                <option value="">Sin dato</option>
                <option value="turista">Turista</option>
                <option value="residente">Residente</option>
              </select>
            </label>
            <label>
              {medioPago === "T" ? "N° de operación" : "Observaciones"}
              <input value={observaciones} onChange={(e) => setObservaciones(e.target.value)} maxLength={300} />
            </label>
          </div>
          <p className="total-caja">Total: {formatCentavos(total)}</p>
          <MensajeError error={vender.error} />
          <button type="button" disabled={vender.isPending} onClick={() => vender.mutate()}>
            {vender.isPending ? "Guardando…" : "Confirmar venta"}
          </button>
        </div>
      )}
      {ok && <p className="ok venta-ok">{ok}</p>}
    </section>
  );
}
