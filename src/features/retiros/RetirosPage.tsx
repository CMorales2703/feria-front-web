import { useQuery } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { useAuth } from "../auth/AuthProvider";
import { apiFetch, postJson } from "../../shared/api/client";
import { query } from "../../shared/api/consultas";
import type { Retiro } from "../../shared/api/tipos";
import { MensajeError } from "../../shared/ui/Error";
import { formatCentavos, pesosACentavos } from "../../shared/ui/format";
import { fechaCorta, hoy, useGuardar } from "../../shared/ui/hooks";
import { MotivoModal } from "../../shared/ui/MotivoModal";
import { SelectorEmprendimiento } from "../../shared/ui/SelectorEmprendimiento";
import { useT } from "../../shared/i18n";

// Hoja "RETIROS por emprendedor".
export function RetirosPage() {
  const { puede } = useAuth();
  const { t } = useT();
  const [emp, setEmp] = useState<number>();
  const [anulando, setAnulando] = useState<Retiro | null>(null);
  const params = { emprendimientoId: emp };
  const { data = [], error } = useQuery({
    queryKey: ["retiros", params],
    queryFn: () => apiFetch<{ data: Retiro[] }>(`/retiros?${query(params)}`).then((r) => r.data),
  });
  const anular = useGuardar(({ id, motivo }: { id: number; motivo: string }) => postJson(`/retiros/${id}/anular`, { motivo }), [
    ["retiros"],
    ["saldos"],
  ]);
  const total = data.filter((r) => !r.anulado).reduce((s, r) => s + r.montoCentavos, 0);

  return (
    <section>
      <h1>{t("retiros.titulo")}</h1>
      {puede("retiros.crear") && <FormularioRetiro />}
      <div className="card form-linea">
        <SelectorEmprendimiento valor={emp} onCambio={setEmp} />
        <p className="resumen">{t("comun.totalValor", { total: formatCentavos(total) })}</p>
      </div>
      <MensajeError error={error} />
      <div className="card tabla-scroll">
        <table className="tabla">
          <thead>
            <tr>
              <th>{t("comun.fecha")}</th>
              <th>{t("comun.emprendimiento")}</th>
              <th className="num">{t("retiros.monto")}</th>
              <th>{t("retiros.recibio")}</th>
              <th>{t("retiros.registro")}</th>
              <th>{t("comun.obs")}</th>
              {puede("retiros.anular") && <th />}
            </tr>
          </thead>
          <tbody>
            {data.map((r) => (
              <tr key={r.id} className={r.anulado ? "anulada" : ""}>
                <td>{fechaCorta(r.fecha)}</td>
                <td>
                  {r.emprendimiento.codigo} · {r.emprendimiento.nombre}
                </td>
                <td className="num">{formatCentavos(r.montoCentavos)}</td>
                <td>{r.recibidoPor}</td>
                <td>{r.registradoPor}</td>
                <td>{r.anulado ? t("comun.anuladoMotivo", { motivo: r.motivoAnulacion ?? "" }) : (r.observaciones ?? "")}</td>
                {puede("retiros.anular") && (
                  <td>
                    {!r.anulado && (
                      <button className="secundario" onClick={() => setAnulando(r)}>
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
          titulo={t("retiros.anularTitulo")}
          detalle={`${anulando.emprendimiento.nombre} · ${formatCentavos(anulando.montoCentavos)}`}
          accion={t("retiros.anularAccion")}
          pendiente={anular.isPending}
          error={anular.error}
          onVolver={() => setAnulando(null)}
          onConfirmar={(motivo) => anular.mutate({ id: anulando.id, motivo }, { onSuccess: () => setAnulando(null) })}
        />
      )}
    </section>
  );
}

function FormularioRetiro() {
  const { t } = useT();
  const [emp, setEmp] = useState<number>();
  const [monto, setMonto] = useState("");
  const [recibidoPor, setRecibidoPor] = useState("");
  const [fecha, setFecha] = useState(hoy());
  const [errorLocal, setErrorLocal] = useState<string | null>(null);
  const guardar = useGuardar((d: Record<string, unknown>) => postJson("/retiros", d), [["retiros"], ["saldos"]]);
  const alEnviar = (e: FormEvent) => {
    e.preventDefault();
    const montoCentavos = pesosACentavos(monto);
    if (!montoCentavos) return setErrorLocal(t("retiros.montoInvalido"));
    setErrorLocal(null);
    guardar.mutate({ emprendimientoId: emp, montoCentavos, recibidoPor, fecha }, { onSuccess: () => (setMonto(""), setRecibidoPor("")) });
  };
  return (
    <form className="card form-linea" onSubmit={alEnviar}>
      <SelectorEmprendimiento valor={emp} onCambio={setEmp} requerido />
      <label>
        {t("retiros.montoPesos")}
        <input value={monto} onChange={(e) => setMonto(e.target.value)} required inputMode="decimal" />
      </label>
      <label>
        {t("retiros.recibio")}
        <input value={recibidoPor} onChange={(e) => setRecibidoPor(e.target.value)} required minLength={2} maxLength={100} />
      </label>
      <label>
        {t("comun.fecha")}
        <input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} />
      </label>
      <button type="submit" disabled={guardar.isPending}>
        {t("retiros.registrar")}
      </button>
      {errorLocal && <p className="error">{errorLocal}</p>}
      <MensajeError error={guardar.error} />
    </form>
  );
}
