import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Link } from "react-router";
import { useAuth } from "../auth/AuthProvider";
import { apiFetch } from "../../shared/api/client";
import { query } from "../../shared/api/consultas";
import type { Tablero } from "../../shared/api/tipos";
import { MensajeError } from "../../shared/ui/Error";
import { formatCentavos } from "../../shared/ui/format";
import { fechaCorta } from "../../shared/ui/hooks";

// Hojas "TABLERO" y "Resumen VENTAS x día".
export function InicioPage() {
  const { usuario, puede } = useAuth();
  return (
    <section>
      <h1>Hola, {usuario?.nombre}</h1>
      {usuario?.emprendimiento && (
        <p>
          Estás viendo los datos de{" "}
          <strong>{usuario.emprendimiento.nombre}</strong> (
          {usuario.emprendimiento.codigo}).
        </p>
      )}
      {usuario?.rol.alcance === "comunidades" && (
        <p>
          {usuario.comunidades.length ? (
            <>
              Tenés a cargo: <strong>{usuario.comunidades.map((c) => `${c.nombre} (${c.nomenclatura})`).join(", ")}</strong>.
            </>
          ) : (
            "Todavía no tenés comunidades a cargo. Pedile al Pewtun que te asigne una."
          )}
        </p>
      )}
      {puede("ventas.crear") && (
        <p>
          <Link to="/caja" className="boton">
            Ir a la caja
          </Link>
        </p>
      )}
      {puede("saldos.ver") && <TableroVentas />}
    </section>
  );
}

function TableroVentas() {
  const [desde, setDesde] = useState("");
  const [hasta, setHasta] = useState("");
  const params = { desde, hasta };
  const { data: t, error } = useQuery({
    queryKey: ["tablero", params],
    queryFn: () => apiFetch<Tablero>(`/tablero?${query(params)}`),
  });
  return (
    <>
      <div className="card form-linea">
        <label>
          Desde
          <input
            type="date"
            value={desde}
            onChange={(e) => setDesde(e.target.value)}
          />
        </label>
        <label>
          Hasta
          <input
            type="date"
            value={hasta}
            onChange={(e) => setHasta(e.target.value)}
          />
        </label>
      </div>
      <MensajeError error={error} />
      {t && (
        <>
          <div className="tarjetas">
            <Tarjeta
              titulo="Total vendido"
              valor={formatCentavos(t.totalCentavos)}
            />
            <Tarjeta
              titulo="Efectivo"
              valor={formatCentavos(t.efectivoCentavos)}
            />
            <Tarjeta
              titulo="Transferencia"
              valor={formatCentavos(t.transferenciaCentavos)}
            />
            <Tarjeta titulo="Ventas" valor={String(t.ventas)} />
            <Tarjeta titulo="Productos vendidos" valor={String(t.unidades)} />
            <Tarjeta
              titulo="Venta promedio"
              valor={
                t.ventas
                  ? formatCentavos(Math.round(t.totalCentavos / t.ventas))
                  : "-"
              }
            />
            <Tarjeta
              titulo="Turistas / residentes"
              valor={`${t.turistas} / ${t.residentes}`}
            />
          </div>
          <div className="fila-doble">
            <div className="card">
              <h2>Por día y turno</h2>
              <div className="tabla-scroll">
                <table className="tabla">
                  <thead>
                    <tr>
                      <th>Día</th>
                      <th>Turno</th>
                      <th className="num">Efectivo</th>
                      <th className="num">Transf.</th>
                      <th className="num">Ventas</th>
                    </tr>
                  </thead>
                  <tbody>
                    {t.porDia.map((d) => (
                      <tr key={d.fecha + d.turno}>
                        <td>{fechaCorta(d.fecha)}</td>
                        <td>{d.turno === "M" ? "Mañana" : "Tarde"}</td>
                        <td className="num">
                          {formatCentavos(d.efectivoCentavos)}
                        </td>
                        <td className="num">
                          {formatCentavos(d.transferenciaCentavos)}
                        </td>
                        <td className="num">{d.ventas}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            <div className="card">
              <h2>Más vendidos</h2>
              <div className="tabla-scroll">
                <table className="tabla">
                  <thead>
                    <tr>
                      <th>Código</th>
                      <th>Producto</th>
                      <th className="num">Unid.</th>
                      <th className="num">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {t.topProductos.map((p) => (
                      <tr key={p.codigo}>
                        <td>{p.codigo}</td>
                        <td>{p.descripcion}</td>
                        <td className="num">{p.unidades}</td>
                        <td className="num">
                          {formatCentavos(p.totalCentavos)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </>
      )}
    </>
  );
}

const Tarjeta = ({ titulo, valor }: { titulo: string; valor: string }) => (
  <div className="card tarjeta">
    <span className="tarjeta-titulo">{titulo}</span>
    <strong className="tarjeta-valor">{valor}</strong>
  </div>
);
