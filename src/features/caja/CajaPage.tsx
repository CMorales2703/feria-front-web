import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useDeferredValue, useState } from "react";
import { ApiError, apiFetch, postJson } from "../../shared/api/client";
import { useProductos } from "../../shared/api/consultas";
import type { Producto } from "../../shared/api/tipos";
import { MensajeError } from "../../shared/ui/Error";
import { formatCentavos } from "../../shared/ui/format";

// Hoja "Ventas" de la planilla, pero como caja: se escribe (o escanea) el
// código, se arma la venta y se confirma. Precio y total los calcula la API.

type Linea = { producto: Producto; cantidad: number };

export function CajaPage() {
  const qc = useQueryClient();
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

  // Agrega un producto ya encontrado, controlando el stock contra lo que ya hay en la venta.
  const sumar = (p: Producto) => {
    setErrorCodigo(null);
    setOk(null);
    const yaHay = lineas.find((l) => l.producto.id === p.id)?.cantidad ?? 0;
    if (p.stock !== undefined && yaHay + cantidad > p.stock) {
      setErrorCodigo(`Stock insuficiente de ${p.codigo}: quedan ${p.stock - yaHay}`);
      return false;
    }
    setLineas((ls) =>
      yaHay ? ls.map((l) => (l.producto.id === p.id ? { ...l, cantidad: l.cantidad + cantidad } : l)) : [...ls, { producto: p, cantidad }],
    );
    setCantidad(1);
    return true;
  };

  // Enter con un código completo (lector o tipeo): lo busca directo, aunque no esté en la lista.
  const porCodigo = async (cod: string) => {
    try {
      return sumar(await apiFetch<Producto>(`/productos/codigo/${cod}`));
    } catch (err) {
      setErrorCodigo(err instanceof ApiError ? err.message : "No se pudo buscar el producto");
      return false;
    }
  };

  const total = lineas.reduce((s, l) => s + l.producto.precioCentavos * l.cantidad, 0);

  return (
    <section className="caja">
      <h1>Caja</h1>
      <div className="card">
        <div className="form-linea">
          <div className="buscador-caja-envoltorio crece">
            <BuscadorProducto onElegir={sumar} onCodigo={porCodigo} />
          </div>
          <label>
            Cantidad
            <input type="number" min={1} max={1000} value={cantidad} onChange={(e) => setCantidad(Math.max(1, Number(e.target.value)))} />
          </label>
        </div>
        <p className="error lugar-error" role="alert">
          {errorCodigo}
        </p>
      </div>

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

const CODIGO = /^[A-Z]{3}\d{5}$/;

// Un solo campo para buscar por código (ABC00001) o por descripción.
// Muestra hasta 8 sugerencias: flechas para moverse, Enter agrega, Escape limpia.
function BuscadorProducto({ onElegir, onCodigo }: { onElegir: (p: Producto) => boolean; onCodigo: (codigo: string) => Promise<boolean> }) {
  const [texto, setTexto] = useState("");
  const [marcado, setMarcado] = useState(0);
  const q = useDeferredValue(texto.trim());
  const { data = [], isFetching } = useProductos({ q: q.length >= 2 ? q : undefined });
  const lista = q.length >= 2 ? data.slice(0, 8) : [];
  const indice = Math.min(marcado, Math.max(lista.length - 1, 0));
  const abierta = q.length >= 2 && !isFetching;

  const limpiar = () => {
    setTexto("");
    setMarcado(0);
  };
  const elegir = (p: Producto | undefined) => {
    if (p && onElegir(p)) limpiar();
  };

  return (
    <>
      <label>
        Producto
        <input
          type="search"
          className="buscador-caja"
          placeholder="Código (ABC00001) o descripción"
          value={texto}
          autoFocus
          autoComplete="off"
          role="combobox"
          aria-expanded={abierta}
          aria-controls="sugerencias-caja"
          aria-activedescendant={abierta && lista[indice] ? `sugerencia-${lista[indice].id}` : undefined}
          onChange={(e) => {
            setTexto(e.target.value);
            setMarcado(0);
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setMarcado((i) => Math.min(i + 1, lista.length - 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setMarcado((i) => Math.max(i - 1, 0));
            } else if (e.key === "Escape") {
              limpiar();
            } else if (e.key === "Enter") {
              e.preventDefault();
              const cod = texto.trim().toUpperCase();
              if (CODIGO.test(cod)) void onCodigo(cod).then((ok) => ok && limpiar());
              else elegir(lista[indice]);
            }
          }}
        />
      </label>
      {abierta && (
        <ul className="sugerencias" id="sugerencias-caja" role="listbox">
          {lista.length === 0 && <li className="sin-resultados">No hay productos con "{q}"</li>}
          {lista.map((p, i) => (
            <li
              key={p.id}
              id={`sugerencia-${p.id}`}
              role="option"
              aria-selected={i === indice}
              className={i === indice ? "marcada" : ""}
              onMouseEnter={() => setMarcado(i)}
              onMouseDown={(e) => {
                e.preventDefault(); // que el input no pierda el foco
                elegir(p);
              }}
            >
              <span>
                <strong>{p.codigo}</strong> · {p.descripcion}
                <br />
                <small>{p.emprendimiento.nombre}</small>
              </span>
              {p.stock !== undefined && <span className={`chip-stock ${p.stock <= 0 ? "sin" : ""}`}>{p.stock} en stock</span>}
              <span className="sugerencia-precio">{formatCentavos(p.precioCentavos)}</span>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
