import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { apiFetch } from "../../shared/api/client";
import { query } from "../../shared/api/consultas";
import { MensajeError } from "../../shared/ui/Error";
import { formatCentavos } from "../../shared/ui/format";
import { useT, type Clave } from "../../shared/i18n";

// Sección Reportes (Pewtun): un dashboard de toda la feria que vamos a ir
// ampliando. Cada bloque es una tarjeta; para sumar un reporte nuevo se agrega
// su consulta en la API (features/reportes) y su tarjeta acá.

type Resumen = {
  porComunidad: { id: number; nomenclatura: string; nombre: string; emprendedores: number; ventasCentavos: number; unidades: number }[];
  porTurno: { turno: "M" | "T"; ventas: number; totalCentavos: number }[];
  porDiaSemana: { dia: number; totalCentavos: number }[];
  asistencia: { turnosConCajero: number; presentes: number; ausentes: number; sinConfirmar: number };
  cajeros: { nombre: string; presentes: number; ausentes: number }[];
};

// Barra horizontal de una sola serie: el largo es la magnitud; el número va
// al lado en color de texto, y el detalle aparece al pasar el mouse.
function Barras({ filas }: { filas: { clave: string; etiqueta: string; valor: number; detalle: string }[] }) {
  const max = Math.max(1, ...filas.map((f) => f.valor));
  return (
    <ul className="barras">
      {filas.map((f) => (
        <li key={f.clave} title={f.detalle}>
          <span className="barras-etiqueta">{f.etiqueta}</span>
          <span className="barras-pista">
            <span className="barras-barra" style={{ width: `${(f.valor / max) * 100}%` }} />
          </span>
          <span className="barras-valor">{formatCentavos(f.valor)}</span>
        </li>
      ))}
    </ul>
  );
}

const Tarjeta = ({ titulo, valor }: { titulo: string; valor: string | number }) => (
  <div className="card tarjeta">
    <span className="tarjeta-titulo">{titulo}</span>
    <strong className="tarjeta-valor">{valor}</strong>
  </div>
);

export function ReportesPage() {
  const { t } = useT();
  const dia = (d: number) => t(`dia.${d}` as Clave);
  const [desde, setDesde] = useState("");
  const [hasta, setHasta] = useState("");
  const params = { desde, hasta };
  const { data, error, isLoading } = useQuery({
    queryKey: ["reportes", params],
    queryFn: () => apiFetch<Resumen>(`/reportes/resumen?${query(params)}`),
  });
  const total = data?.porComunidad.reduce((s, c) => s + c.ventasCentavos, 0) ?? 0;

  return (
    <section>
      <h1>{t("reportes.titulo")}</h1>
      <div className="card form-linea">
        <label>
          {t("comun.desde")}
          <input type="date" value={desde} onChange={(e) => setDesde(e.target.value)} />
        </label>
        <label>
          {t("comun.hasta")}
          <input type="date" value={hasta} onChange={(e) => setHasta(e.target.value)} />
        </label>
      </div>
      <MensajeError error={error} />
      {isLoading && <p className="cargando">{t("comun.cargando")}</p>}
      {data && (
        <>
          <div className="tarjetas">
            <Tarjeta titulo={t("reportes.vendido")} valor={formatCentavos(total)} />
            <Tarjeta titulo={t("reportes.comunidades")} valor={data.porComunidad.length} />
            <Tarjeta titulo={t("reportes.turnosConCajero")} valor={data.asistencia.turnosConCajero} />
            <Tarjeta titulo={t("reportes.cajerosFueron")} valor={data.asistencia.presentes} />
            <Tarjeta titulo={t("reportes.noFueron")} valor={`${data.asistencia.ausentes} / ${data.asistencia.sinConfirmar}`} />
          </div>

          <div className="tarjetas-alertas">
            <div className="card">
              <h2>{t("reportes.porComunidad")}</h2>
              <Barras
                filas={data.porComunidad.map((c) => ({
                  clave: String(c.id),
                  etiqueta: `${c.nomenclatura} · ${c.nombre}`,
                  valor: c.ventasCentavos,
                  detalle: t("reportes.detalleComunidad", { nombre: c.nombre, total: formatCentavos(c.ventasCentavos), unidades: c.unidades, emprendedores: c.emprendedores }),
                }))}
              />
            </div>
            <div className="card">
              <h2>{t("reportes.porDia")}</h2>
              <Barras
                filas={[1, 2, 3, 4, 5, 6, 0].map((d) => {
                  const v = data.porDiaSemana.find((x) => x.dia === d)?.totalCentavos ?? 0;
                  return { clave: String(d), etiqueta: dia(d), valor: v, detalle: `${dia(d)}: ${formatCentavos(v)}` };
                })}
              />
              <h2>{t("reportes.porTurno")}</h2>
              <Barras
                filas={data.porTurno.map((x) => ({
                  clave: x.turno,
                  etiqueta: x.turno === "M" ? t("comun.manana") : t("comun.tarde"),
                  valor: x.totalCentavos,
                  detalle: t("reportes.detalleTurno", { n: x.ventas, total: formatCentavos(x.totalCentavos) }),
                }))}
              />
            </div>
          </div>

          <div className="card tabla-scroll">
            <h2>{t("reportes.asistencia")}</h2>
            <table className="tabla">
              <thead>
                <tr>
                  <th>{t("reportes.cajero")}</th>
                  <th className="num">{t("reportes.fue")}</th>
                  <th className="num">{t("reportes.noFue")}</th>
                </tr>
              </thead>
              <tbody>
                {data.cajeros.map((c) => (
                  <tr key={c.nombre}>
                    <td>{c.nombre}</td>
                    <td className="num">{c.presentes}</td>
                    <td className="num">{c.ausentes}</td>
                  </tr>
                ))}
                {!data.cajeros.length && (
                  <tr>
                    <td colSpan={3} className="ayuda">
                      {t("reportes.sinAsistencias")}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <p className="ayuda">{t("reportes.mas")}</p>
        </>
      )}
    </section>
  );
}
