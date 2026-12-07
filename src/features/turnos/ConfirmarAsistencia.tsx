import { useState } from "react";
import { useAuth } from "../auth/AuthProvider";
import { postJson } from "../../shared/api/client";
import { useGuardar } from "../../shared/ui/hooks";
import { NOMBRE_TURNO, useTurnosHoy } from "./api";

// Al iniciar sesión el día de su turno, el cajero confirma si está en la feria.
// Con "Sí" queda presente y se le habilita la caja; con "No" queda ausente
// (eso cuenta para la comisión). "Más tarde" lo vuelve a preguntar al recargar.
export function ConfirmarAsistencia() {
  const { puede } = useAuth();
  const { data } = useTurnosHoy(puede("turnos.anotarse"));
  const [posponer, setPosponer] = useState(false);
  const confirmar = useGuardar(
    ({ id, presente }: { id: number; presente: boolean }) => postJson(`/turnos/${id}/asistencia`, { presente }),
    [["turnos"]],
  );
  // Solo se pregunta por el turno de ahora (el de la tarde se pregunta a la tarde).
  const pendiente = data?.mios.find((t) => t.estado === "asignado" && t.turno === data.turnoActual);
  if (!pendiente || posponer) return null;

  return (
    <div className="modal-fondo" role="presentation">
      <div className="modal" role="alertdialog" aria-modal="true" aria-labelledby="asistencia-titulo">
        <h2 id="asistencia-titulo">¿Estás en la feria?</h2>
        <p>
          Hoy te toca la caja en el turno <strong>{NOMBRE_TURNO[pendiente.turno].toLowerCase()}</strong>. Confirmá si estás para
          poder cobrar.
        </p>
        {confirmar.error && <p className="error">{confirmar.error.message}</p>}
        <div className="acciones">
          <button type="button" className="secundario" onClick={() => setPosponer(true)}>
            Más tarde
          </button>
          <button type="button" className="secundario" onClick={() => confirmar.mutate({ id: pendiente.id, presente: false })}>
            No voy
          </button>
          <button type="button" disabled={confirmar.isPending} onClick={() => confirmar.mutate({ id: pendiente.id, presente: true })}>
            Sí, estoy
          </button>
        </div>
      </div>
    </div>
  );
}
