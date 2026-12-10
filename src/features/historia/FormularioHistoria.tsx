import { useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { mensajeDeError, useT } from "../../shared/i18n";
import { CAMPOS, SECCIONES, type Respuestas } from "./preguntas";

type Props = {
  inicial: Respuestas;
  pendiente: boolean;
  error: unknown;
  // Texto del botón de guardar.
  accion: string;
  // Si es la primera carga del emprendedor, avisa que después no se puede editar.
  primeraCarga?: boolean;
  onGuardar: (r: Respuestas) => void;
  onCancelar: () => void;
};

// Cuestionario por secciones. Todo es obligatorio. Al cancelar con algo
// escrito, pide confirmar porque se pierde lo cargado.
export function FormularioHistoria({ inicial, pendiente, error, accion, primeraCarga, onGuardar, onCancelar }: Props) {
  const { t } = useT();
  const [r, setR] = useState(inicial);
  const [confirmarSalida, setConfirmarSalida] = useState(false);
  const cambios = CAMPOS.some((c) => r[c] !== inicial[c]);
  const completo = CAMPOS.every((c) => r[c].trim() !== "");

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    if (!completo || pendiente) return;
    onGuardar(Object.fromEntries(CAMPOS.map((c) => [c, r[c].trim()])) as Respuestas);
  };
  const cancelar = () => (cambios ? setConfirmarSalida(true) : onCancelar());

  return (
    <form className="form-historia" onSubmit={enviar}>
      {SECCIONES.map((s) => (
        <fieldset key={s.titulo} className="card seccion-historia">
          <legend>{t(s.titulo)}</legend>
          {s.preguntas.map((p) => (
            <label key={p.campo}>
              <span>
                {t(p.texto)} <span className="obligatorio" aria-hidden="true">*</span>
              </span>
              {p.corta ? (
                <input value={r[p.campo]} maxLength={3000} required onChange={(e) => setR({ ...r, [p.campo]: e.target.value })} />
              ) : (
                <textarea
                  rows={4}
                  value={r[p.campo]}
                  maxLength={3000}
                  required
                  onChange={(e) => setR({ ...r, [p.campo]: e.target.value })}
                  placeholder={t("historia.respuestaLarga")}
                />
              )}
            </label>
          ))}
        </fieldset>
      ))}
      {primeraCarga && <p className="ayuda">{t("historia.unaVez")}</p>}
      {error != null && <p className="error">{mensajeDeError(t, error, "historia.noSePudo")}</p>}
      <div className="acciones">
        <button type="button" className="secundario" onClick={cancelar} disabled={pendiente}>
          {t("comun.cancelar")}
        </button>
        <button type="submit" disabled={!completo || pendiente}>
          {pendiente ? t("comun.guardando") : accion}
        </button>
      </div>
      {confirmarSalida &&
        createPortal(
          <div className="modal-fondo modal-encima" role="presentation">
            <div className="modal" role="alertdialog" aria-modal="true" aria-labelledby="salir-historia">
              <h2 id="salir-historia">{t("historia.salirTitulo")}</h2>
              <p>{t("historia.salirTexto")}</p>
              <div className="acciones">
                <button type="button" className="secundario" onClick={() => setConfirmarSalida(false)}>
                  {t("historia.seguirCompletando")}
                </button>
                <button type="button" className="peligro" onClick={onCancelar}>
                  {t("historia.salirIgual")}
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </form>
  );
}
