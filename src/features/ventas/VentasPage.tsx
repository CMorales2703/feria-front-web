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

export function VentasPage() {
  const { puede } = useAuth();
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
      <h1>Ventas</h1>
      <div className="card form-linea">
        <label>
          Desde
          <input type="date" value={desde} onChange={(e) => setDesde(e.target.value)} />
        </label>
        <label>
          Hasta
          <input type="date" value={hasta} onChange={(e) => setHasta(e.target.value)} />
        </label>
        <SelectorEmprendimiento valor={emp} onCambio={setEmp} />
        <label className="check">
          <input type="checkbox" checked={anuladas} onChange={(e) => setAnuladas(e.target.checked)} /> Ver anuladas
        </label>
      </div>
      <MensajeError error={error} />
      {isLoading && <p className="cargando">Cargando…</p>}
      {data && (
        <div className="card tabla-scroll">
          <p className="resumen">
            {data.data.length} líneas · Total {formatCentavos(data.totalCentavos)}
          </p>
          <table className="tabla">
            <thead>
              <tr>
                <th>#</th>
                <th>Fecha</th>
                <th>Turno</th>
                <th>Pago</th>
                <th>Código</th>
                <th>Descripción</th>
                <th>Emprendimiento</th>
                <th className="num">Cant.</th>
                <th className="num">Unitario</th>
                <th className="num">Total</th>
                <th>Cliente</th>
                <th>Obs.</th>
                {puede("ventas.anular") && <th />}
              </tr>
            </thead>
            <tbody>
              {data.data.map((l, i) => (
                <tr key={`${l.ventaId}-${l.codigo}-${i}`} className={l.anulada ? "anulada" : ""}>
                  <td>{l.ventaId}</td>
                  <td>{fechaCorta(l.fecha)}</td>
                  <td>{l.turno}</td>
                  <td>{l.medioPago === "E" ? "Efectivo" : "Transf."}</td>
                  <td>{l.codigo}</td>
                  <td>{l.descripcion}</td>
                  <td>{l.emprendimiento.nombre}</td>
                  <td className="num">{l.cantidad}</td>
                  <td className="num">{formatCentavos(l.precioUnitarioCentavos)}</td>
                  <td className="num">{formatCentavos(l.subtotalCentavos)}</td>
                  <td>{l.tipoCliente ?? ""}</td>
                  <td>{l.anulada ? "ANULADA" : (l.observaciones ?? "")}</td>
                  {puede("ventas.anular") && (
                    <td>
                      {!l.anulada && (i === 0 || data.data[i - 1]!.ventaId !== l.ventaId) && (
                        <button type="button" className="secundario" onClick={() => setAnulando(l.ventaId)}>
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
      )}
      {anulando !== null && (
        <MotivoModal
          titulo={`Anular venta #${anulando}`}
          detalle="Se anula la venta completa y el stock vuelve."
          accion="Anular venta"
          pendiente={anular.isPending}
          error={anular.error}
          onVolver={() => setAnulando(null)}
          onConfirmar={(motivo) => anular.mutate({ id: anulando, motivo }, { onSuccess: () => setAnulando(null) })}
        />
      )}
    </section>
  );
}
