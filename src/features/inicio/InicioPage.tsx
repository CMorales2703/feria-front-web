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
import { useT } from "../../shared/i18n";
import { ProximosAVencer } from "./ProximosAVencer";
import { StockBajo } from "./StockBajo";

// Hojas "TABLERO" y "Resumen VENTAS x día".
export function InicioPage() {
  const { usuario, puede } = useAuth();
  const { t } = useT();
  return (
    <section>
      <h1>{t("perfil.hola", { nombre: usuario?.nombre ?? "" })}</h1>
      {usuario?.emprendimiento && (
        <p>
          {t("inicio.viendo")}{" "}
          <strong>{usuario.emprendimiento.nombre}</strong> (
          {usuario.emprendimiento.codigo}).
        </p>
      )}
      {usuario?.rol.alcance === "comunidades" && (
        <p>
          {usuario.comunidades.length ? (
            <>
              {t("inicio.aCargo")} <strong>{usuario.comunidades.map((c) => `${c.nombre} (${c.nomenclatura})`).join(", ")}</strong>.
            </>
          ) : (
            t("inicio.sinComunidades")
          )}
        </p>
      )}
      {puede("ventas.crear") && (
        <p>
          <Link to="/caja" className="boton">
            {t("inicio.irCaja")}
          </Link>
        </p>
      )}
      {puede("stock.ver") && (usuario?.emprendimiento || usuario?.rol.alcance !== "propio") && (
        <>
          <StockBajo />
          <ProximosAVencer propio={usuario?.rol.alcance === "propio"} />
        </>
      )}
      {puede("saldos.ver") && <TableroVentas />}
    </section>
  );
}

function TableroVentas() {
  const { t } = useT();
  const [desde, setDesde] = useState("");
  const [hasta, setHasta] = useState("");
  const params = { desde, hasta };
  const { data: tab, error } = useQuery({
    queryKey: ["tablero", params],
    queryFn: () => apiFetch<Tablero>(`/tablero?${query(params)}`),
  });
  return (
    <>
      <div className="card form-linea">
        <label>
          {t("comun.desde")}
          <input
            type="date"
            value={desde}
            onChange={(e) => setDesde(e.target.value)}
          />
        </label>
        <label>
          {t("comun.hasta")}
          <input
            type="date"
            value={hasta}
            onChange={(e) => setHasta(e.target.value)}
          />
        </label>
      </div>
      <MensajeError error={error} />
      {tab && (
        <>
          <div className="tarjetas">
            <Tarjeta
              titulo={t("inicio.totalVendido")}
              valor={formatCentavos(tab.totalCentavos)}
            />
            <Tarjeta
              titulo={t("comun.efectivo")}
              valor={formatCentavos(tab.efectivoCentavos)}
            />
            <Tarjeta
              titulo={t("comun.transferencia")}
              valor={formatCentavos(tab.transferenciaCentavos)}
            />
            <Tarjeta titulo={t("comun.ventas")} valor={String(tab.ventas)} />
            <Tarjeta titulo={t("inicio.productosVendidos")} valor={String(tab.unidades)} />
            <Tarjeta
              titulo={t("inicio.promedio")}
              valor={
                tab.ventas
                  ? formatCentavos(Math.round(tab.totalCentavos / tab.ventas))
                  : "-"
              }
            />
            <Tarjeta
              titulo={t("inicio.turistas")}
              valor={`${tab.turistas} / ${tab.residentes}`}
            />
          </div>
          <div className="fila-doble">
            <div className="card">
              <h2>{t("inicio.porDia")}</h2>
              <div className="tabla-scroll">
                <table className="tabla">
                  <thead>
                    <tr>
                      <th>{t("inicio.dia")}</th>
                      <th>{t("comun.turno")}</th>
                      <th className="num">{t("comun.efectivo")}</th>
                      <th className="num">{t("comun.transfCorto")}</th>
                      <th className="num">{t("comun.ventas")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tab.porDia.map((d) => (
                      <tr key={d.fecha + d.turno}>
                        <td>{fechaCorta(d.fecha)}</td>
                        <td>{d.turno === "M" ? t("comun.manana") : t("comun.tarde")}</td>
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
              <h2>{t("inicio.masVendidos")}</h2>
              <div className="tabla-scroll">
                <table className="tabla">
                  <thead>
                    <tr>
                      <th>{t("comun.codigo")}</th>
                      <th>{t("inicio.producto")}</th>
                      <th className="num">{t("inicio.unid")}</th>
                      <th className="num">{t("comun.total")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tab.topProductos.map((p) => (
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
