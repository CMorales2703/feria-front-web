import { useQuery } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { useAuth } from "../auth/AuthProvider";
import { apiFetch, postJson } from "../../shared/api/client";
import { query } from "../../shared/api/consultas";
import type { Ingreso } from "../../shared/api/tipos";
import { MensajeError } from "../../shared/ui/Error";
import { fechaCorta, hoy, useGuardar } from "../../shared/ui/hooks";
import { MotivoModal } from "../../shared/ui/MotivoModal";
import { SelectorEmprendimiento } from "../../shared/ui/SelectorEmprendimiento";

// Hoja "Ingreso de STOCK".
export function StockPage() {
  const { puede } = useAuth();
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
      <h1>Ingresos de stock</h1>
      {puede("stock.ingresar") && <FormularioIngreso />}
      <div className="card form-linea">
        <SelectorEmprendimiento valor={emp} onCambio={setEmp} />
      </div>
      <MensajeError error={error} />
      <div className="card tabla-scroll">
        <table className="tabla">
          <thead>
            <tr>
              <th>Fecha</th>
              <th>Código</th>
              <th>Descripción</th>
              <th>Emprendimiento</th>
              <th className="num">Cantidad</th>
              <th>Cargó</th>
              <th>Obs.</th>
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
                <td>{i.anulado ? `ANULADO: ${i.motivoAnulacion}` : (i.observaciones ?? "")}</td>
                {puede("stock.anular") && (
                  <td>
                    {!i.anulado && (
                      <button className="secundario" onClick={() => setAnulando(i)}>
                        Anular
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
          titulo="Anular ingreso de stock"
          detalle={`${anulando.producto.codigo} · ${anulando.cantidad} unidades`}
          accion="Anular ingreso"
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
  const [codigo, setCodigo] = useState("");
  const [cantidad, setCantidad] = useState(1);
  const [fecha, setFecha] = useState(hoy());
  const [observaciones, setObservaciones] = useState("");
  const guardar = useGuardar((d: Record<string, unknown>) => postJson("/stock/ingresos", d), [["ingresos"], ["productos"]]);
  const alEnviar = (e: FormEvent) => {
    e.preventDefault();
    guardar.mutate(
      { codigo: codigo.trim().toUpperCase(), cantidad, fecha, observaciones: observaciones || null },
      { onSuccess: () => (setCodigo(""), setCantidad(1), setObservaciones("")) },
    );
  };
  return (
    <form className="card form-linea" onSubmit={alEnviar}>
      <label>
        Código
        <input value={codigo} onChange={(e) => setCodigo(e.target.value)} placeholder="MAP007000123" required maxLength={12} />
      </label>
      <label>
        Cantidad
        <input type="number" min={1} value={cantidad} onChange={(e) => setCantidad(Math.max(1, Number(e.target.value)))} />
      </label>
      <label>
        Fecha
        <input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} />
      </label>
      <label>
        Observaciones
        <input value={observaciones} onChange={(e) => setObservaciones(e.target.value)} maxLength={300} />
      </label>
      <button type="submit" disabled={guardar.isPending}>
        Cargar ingreso
      </button>
      <MensajeError error={guardar.error} />
    </form>
  );
}
