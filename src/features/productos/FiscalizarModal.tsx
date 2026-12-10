import { useState } from "react";
import { createPortal } from "react-dom";
import { putJson } from "../../shared/api/client";
import type { Producto } from "../../shared/api/tipos";
import { fechaCorta, useGuardar } from "../../shared/ui/hooks";
import { mensajeDeError, useT } from "../../shared/i18n";

// Fiscalización (Lonco o Pewtun): se controla en mano que el código y, si el
// producto vence, el vencimiento estén puestos en el producto. También permite
// quitarla si el producto ya no cumple.
export function FiscalizarModal({ producto, onCerrar }: { producto: Producto; onCerrar: () => void }) {
  const { t } = useT();
  const [codigoVisible, setCodigoVisible] = useState(false);
  const [vencimientoVisible, setVencimientoVisible] = useState(false);
  const guardar = useGuardar(
    (datos: Record<string, unknown>) => putJson(`/productos/${producto.id}/fiscalizacion`, datos),
    [["productos"]],
  );
  const quitando = producto.fiscalizado;
  const listo = quitando || (codigoVisible && (!producto.llevaVencimiento || vencimientoVisible));

  return createPortal(
    <div className="modal-fondo" role="presentation">
      <form
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="fiscalizar-titulo"
        onSubmit={(e) => {
          e.preventDefault();
          if (!listo || guardar.isPending) return;
          guardar.mutate(quitando ? { fiscalizado: false } : { fiscalizado: true, codigoVisible, vencimientoVisible }, {
            onSuccess: onCerrar,
          });
        }}
      >
        <h2 id="fiscalizar-titulo">{quitando ? t("productos.quitarFiscalizacion") : t("productos.fiscalizar")}</h2>
        <p className="detalle-motivo">
          {producto.codigo} · {producto.descripcion}
        </p>
        {quitando ? (
          <p>{t("productos.quitarFiscalizacionAyuda")}</p>
        ) : (
          <>
            <p className="ayuda">{t("productos.fiscalizarAyuda")}</p>
            <label className="check">
              <input type="checkbox" checked={codigoVisible} onChange={(e) => setCodigoVisible(e.target.checked)} />{" "}
              {t("productos.codigoVisible", { codigo: producto.codigo })}
            </label>
            {producto.llevaVencimiento && (
              <label className="check">
                <input type="checkbox" checked={vencimientoVisible} onChange={(e) => setVencimientoVisible(e.target.checked)} />{" "}
                {t("productos.vencimientoVisible", { fecha: producto.vencimiento ? fechaCorta(producto.vencimiento) : "" })}
              </label>
            )}
          </>
        )}
        {guardar.error != null && <p className="error">{mensajeDeError(t, guardar.error, "productos.noSePudoFiscalizar")}</p>}
        <div className="acciones">
          <button type="button" className="secundario" onClick={onCerrar} disabled={guardar.isPending}>
            {t("comun.volver")}
          </button>
          <button type="submit" className={quitando ? "peligro" : undefined} disabled={!listo || guardar.isPending}>
            {guardar.isPending ? t("comun.guardando") : quitando ? t("productos.quitarFiscalizacion") : t("productos.confirmarFiscalizacion")}
          </button>
        </div>
      </form>
    </div>,
    document.body,
  );
}
