import { useState } from "react";
import { createPortal } from "react-dom";
import { mensajeDeError, useT } from "../i18n";

export const MOTIVO_MINIMO = 5;

// El motivo que se manda: sin espacios de más y con al menos 5 letras (igual
// que pide la API). Devuelve null si todavía no alcanza.
export function motivoValido(texto: string): string | null {
  const limpio = texto.trim().replace(/\s+/g, " ");
  return limpio.length >= MOTIVO_MINIMO ? limpio : null;
}

type Props = {
  titulo: string;
  // Qué se está por cancelar, en una línea (cliente, total…).
  detalle?: string;
  // Texto del botón rojo, por ejemplo "Anular venta".
  accion: string;
  pendiente: boolean;
  error: unknown;
  onConfirmar: (motivo: string) => void;
  onVolver: () => void;
};

// Modal para toda cancelación o anulación: pide el motivo y no deja confirmar
// sin él. No se cierra tocando afuera ni con Esc (así no se pierde lo escrito
// por un toque de más); solo con "Volver", que no cancela nada.
export function MotivoModal({ titulo, detalle, accion, pendiente, error, onConfirmar, onVolver }: Props) {
  const [texto, setTexto] = useState("");
  const { t } = useT();
  const motivo = motivoValido(texto);
  const faltan = MOTIVO_MINIMO - texto.trim().length;

  // Portal al body: el botón suele estar dentro de una celda de tabla, y así el
  // modal no hereda su alineación ni el "no cortar renglón".
  return createPortal(
    <div className="modal-fondo" role="presentation">
      <form
        className="modal modal-motivo"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="motivo-titulo"
        onSubmit={(e) => {
          e.preventDefault();
          if (motivo && !pendiente) onConfirmar(motivo);
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape") e.preventDefault();
        }}
      >
        <h2 id="motivo-titulo">{titulo}</h2>
        {detalle && <p className="detalle-motivo">{detalle}</p>}
        <label>
          {t("motivo.pregunta")}
          <textarea
            autoFocus
            rows={3}
            maxLength={300}
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            placeholder={t("motivo.ejemplo")}
          />
        </label>
        <p className="ayuda" aria-live="polite">
          {motivo ? t("motivo.queda") : faltan === 1 ? t("motivo.falta1") : t("motivo.faltan", { n: faltan })}
        </p>
        {error != null && <p className="error">{mensajeDeError(t, error, "motivo.noSePudo")}</p>}
        <div className="acciones">
          <button type="button" className="secundario" onClick={onVolver} disabled={pendiente}>
            {t("comun.volver")}
          </button>
          <button type="submit" className="peligro" disabled={!motivo || pendiente}>
            {pendiente ? t("comun.guardando") : accion}
          </button>
        </div>
      </form>
    </div>,
    document.body,
  );
}
