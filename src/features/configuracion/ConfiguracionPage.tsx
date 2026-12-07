import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { apiFetch, putJson } from "../../shared/api/client";
import type { ConfigComision } from "../../shared/api/tipos";
import { MensajeError } from "../../shared/ui/Error";
import { useGuardar } from "../../shared/ui/hooks";

const numero = (v: string) => Number(v.replace(",", "."));

export function ConfiguracionPage() {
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
      <h1>Configuración</h1>
      <form
        className="card form"
        onSubmit={(e) => {
          e.preventDefault();
          guardar.mutate({ comisionCajeroPorcentaje: numero(cajero), comisionGeneralPorcentaje: numero(general), periodoComision: periodo });
        }}
      >
        <h2>Comisión de la feria</h2>
        <label>
          % si atendió la caja en el período
          <input value={cajero} onChange={(e) => setCajero(e.target.value)} inputMode="decimal" required />
        </label>
        <label>
          % si no atendió la caja
          <input value={general} onChange={(e) => setGeneral(e.target.value)} inputMode="decimal" required />
        </label>
        <label>
          Período
          <select value={periodo} onChange={(e) => setPeriodo(e.target.value as ConfigComision["periodoComision"])}>
            <option value="semana">Por semana (lunes a domingo)</option>
            <option value="mes">Por mes</option>
          </select>
        </label>
        <p className="ayuda">
          Se descuenta del saldo de cada emprendedor sobre lo que vendió en el período. Cuenta como cajero quien tiene al menos un turno
          con asistencia confirmada en el turnero. Cambiarlo recalcula todos los saldos.
        </p>
        <MensajeError error={guardar.error} />
        {guardar.isSuccess && <p className="ok">Guardado.</p>}
        <button type="submit" disabled={guardar.isPending}>
          Guardar
        </button>
      </form>
    </section>
  );
}
