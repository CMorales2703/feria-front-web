import { useEffect, useState } from "react";
import { useAuth } from "../AuthProvider";
import { debeAvisar, formatoCuenta, segundosRestantes } from "../sesion";
import { useT } from "../../../shared/i18n";

// Modal que aparece 5 minutos antes de que venza la sesión, con cuenta regresiva.
// Renovar pide 12 horas más (POST /auth/refresh); Salir cierra la sesión.
// Si llega a 0, la sesión se da por vencida y RequireAuth manda al login.
export function SesionPorVencer() {
  const { estado, renovar, logout, marcarVencida } = useAuth();
  const { t } = useT();
  const expiraEn = estado.tipo === "logueado" ? estado.sesion.expiraEn : null;
  const [restantes, setRestantes] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [renovando, setRenovando] = useState(false);

  useEffect(() => {
    if (!expiraEn) return;
    const tick = () => {
      const s = segundosRestantes(expiraEn);
      setRestantes(s);
      if (s === 0) marcarVencida();
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [expiraEn, marcarVencida]);

  if (!expiraEn || restantes === null || !debeAvisar(restantes) || restantes === 0) return null;

  const alRenovar = async () => {
    setRenovando(true);
    setError(null);
    try {
      await renovar();
    } catch {
      setError(t("sesion.noRenovo"));
    } finally {
      setRenovando(false);
    }
  };

  return (
    <div className="modal-fondo" role="presentation">
      <div className="modal" role="alertdialog" aria-modal="true" aria-labelledby="sesion-titulo">
        <h2 id="sesion-titulo">{t("sesion.porVencer")}</h2>
        <p className="cuenta" aria-live="polite">
          {formatoCuenta(restantes)}
        </p>
        <p>{t("sesion.seguis")}</p>
        {error && <p className="error">{error}</p>}
        <div className="acciones">
          <button type="button" className="secundario" onClick={() => void logout()}>
            {t("comun.salir")}
          </button>
          <button type="button" onClick={() => void alRenovar()} disabled={renovando}>
            {renovando ? t("sesion.renovando") : t("sesion.renovar")}
          </button>
        </div>
      </div>
    </div>
  );
}
