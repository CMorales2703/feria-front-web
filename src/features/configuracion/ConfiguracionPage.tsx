import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { apiFetch, putJson } from "../../shared/api/client";
import { MensajeError } from "../../shared/ui/Error";
import { useGuardar } from "../../shared/ui/hooks";

export function ConfiguracionPage() {
  const { data } = useQuery({ queryKey: ["configuracion"], queryFn: () => apiFetch<{ retencionPorcentaje: number }>("/configuracion") });
  const [valor, setValor] = useState("");
  useEffect(() => {
    if (data) setValor(String(data.retencionPorcentaje));
  }, [data]);
  const guardar = useGuardar((p: number) => putJson("/configuracion", { retencionPorcentaje: p }), [["configuracion"], ["saldos"]]);
  return (
    <section>
      <h1>Configuración</h1>
      <form
        className="card form"
        onSubmit={(e) => {
          e.preventDefault();
          guardar.mutate(Number(valor.replace(",", ".")));
        }}
      >
        <label>
          % de retención sobre las ventas
          <input value={valor} onChange={(e) => setValor(e.target.value)} inputMode="decimal" required />
        </label>
        <p className="ayuda">Se descuenta del saldo de cada emprendimiento. Cambiarlo recalcula todos los saldos.</p>
        <MensajeError error={guardar.error} />
        {guardar.isSuccess && <p className="ok">Guardado.</p>}
        <button type="submit" disabled={guardar.isPending}>
          Guardar
        </button>
      </form>
    </section>
  );
}
