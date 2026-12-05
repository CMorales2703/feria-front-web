import { useEffect, useState } from "react";
import { useAuth } from "../AuthProvider";
import { debeAvisar, formatoCuenta, segundosRestantes } from "../sesion";

// Modal que aparece 5 minutos antes de que venza la sesión, con cuenta regresiva.
// Renovar pide 12 horas más (POST /auth/refresh); Salir cierra la sesión.
// Si llega a 0, la sesión se da por vencida y RequireAuth manda al login.
export function SesionPorVencer() {
  const { estado, renovar, logout, marcarVencida } = useAuth();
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
      setError("No se pudo renovar. Guardá lo que estés haciendo y volvé a entrar.");
    } finally {
      setRenovando(false);
    }
  };

  return (
    <div className="modal-fondo" role="presentation">
      <div className="modal" role="alertdialog" aria-modal="true" aria-labelledby="sesion-titulo">
        <h2 id="sesion-titulo">Tu sesión está por vencer</h2>
        <p className="cuenta" aria-live="polite">
          {formatoCuenta(restantes)}
        </p>
        <p>¿Seguís ahí? Renová para seguir trabajando 12 horas más.</p>
        {error && <p className="error">{error}</p>}
        <div className="acciones">
          <button type="button" className="secundario" onClick={() => void logout()}>
            Salir
          </button>
          <button type="button" onClick={() => void alRenovar()} disabled={renovando}>
            {renovando ? "Renovando…" : "Renovar sesión"}
          </button>
        </div>
      </div>
    </div>
  );
}
