import { useState } from "react";
import { useAuth } from "../auth/AuthProvider";
import { postJson } from "../../shared/api/client";
import { useGuardar } from "../../shared/ui/hooks";
import { mensajeDeError, useT } from "../../shared/i18n";
import { useTurnosHoy } from "./api";

// Al iniciar sesión el día de su turno, el cajero confirma si está en la feria.
// Con "Sí" queda presente y se le habilita la caja; con "No" queda ausente
// (eso cuenta para la comisión). "Más tarde" lo vuelve a preguntar al recargar.
export function ConfirmarAsistencia() {
  const { puede } = useAuth();
  const { t } = useT();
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
        <h2 id="asistencia-titulo">{t("asistencia.titulo")}</h2>
        <p>{t("asistencia.texto", { turno: t(pendiente.turno === "M" ? "comun.manana" : "comun.tarde").toLowerCase() })}</p>
        {confirmar.error && <p className="error">{mensajeDeError(t, confirmar.error)}</p>}
        <div className="acciones">
          <button type="button" className="secundario" onClick={() => setPosponer(true)}>
            {t("asistencia.masTarde")}
          </button>
          <button type="button" className="secundario" onClick={() => confirmar.mutate({ id: pendiente.id, presente: false })}>
            {t("asistencia.noVoy")}
          </button>
          <button type="button" disabled={confirmar.isPending} onClick={() => confirmar.mutate({ id: pendiente.id, presente: true })}>
            {t("asistencia.siEstoy")}
          </button>
        </div>
      </div>
    </div>
  );
}
