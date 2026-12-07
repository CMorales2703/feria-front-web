import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { apiFetch, putJson } from "../../shared/api/client";
import type { ConfigComision } from "../../shared/api/tipos";
import { MensajeError } from "../../shared/ui/Error";
import { useGuardar } from "../../shared/ui/hooks";
import { useT } from "../../shared/i18n";

const numero = (v: string) => Number(v.replace(",", "."));

export function ConfiguracionPage() {
  const { t } = useT();
  const { data } = useQuery({ queryKey: ["configuracion"], queryFn: () => apiFetch<ConfigComision>("/configuracion") });
  const [cajero, setCajero] = useState("");
  const [general, setGeneral] = useState("");
  const [periodo, setPeriodo] = useState<ConfigComision["periodoComision"]>("semana");
  useEffect(() => {
    if (!data) return;
    setCajero(String(data.comisionCajeroPorcentaje));
    setGeneral(String(data.comisionGeneralPorcentaje));
    setPeriodo(data.periodoComision);
  }, [data]);
  const guardar = useGuardar((d: ConfigComision) => putJson("/configuracion", d), [["configuracion"], ["saldos"]]);
  return (
    <section>
      <h1>{t("config.titulo")}</h1>
      <form
        className="card form"
        onSubmit={(e) => {
          e.preventDefault();
          guardar.mutate({ comisionCajeroPorcentaje: numero(cajero), comisionGeneralPorcentaje: numero(general), periodoComision: periodo });
        }}
      >
        <h2>{t("config.comision")}</h2>
        <label>
          {t("config.cajero")}
          <input value={cajero} onChange={(e) => setCajero(e.target.value)} inputMode="decimal" required />
        </label>
        <label>
          {t("config.general")}
          <input value={general} onChange={(e) => setGeneral(e.target.value)} inputMode="decimal" required />
        </label>
        <label>
          {t("config.periodo")}
          <select value={periodo} onChange={(e) => setPeriodo(e.target.value as ConfigComision["periodoComision"])}>
            <option value="semana">{t("config.semana")}</option>
            <option value="mes">{t("config.mes")}</option>
          </select>
        </label>
        <p className="ayuda">
          {t("config.ayuda")}
        </p>
        <MensajeError error={guardar.error} />
        {guardar.isSuccess && <p className="ok">{t("comun.guardado")}</p>}
        <button type="submit" disabled={guardar.isPending}>
          {t("comun.guardar")}
        </button>
      </form>
    </section>
  );
}
