import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router";
import { authApi } from "../api";
import { useAuth } from "../AuthProvider";
import { mensajeDeError, useT } from "../../../shared/i18n";

export function CambiarPasswordPage() {
  const { usuario, actualizarUsuario } = useAuth();
  const { t } = useT();
  const navigate = useNavigate();
  const [actual, setActual] = useState("");
  const [nueva, setNueva] = useState("");
  const [repetida, setRepetida] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const obligatoria = usuario?.debeCambiarPassword ?? false;

  const alEnviar = async (e: FormEvent) => {
    e.preventDefault();
    if (nueva !== repetida) return setError(t("password.noCoinciden"));
    if (nueva.length < 10) return setError(t("password.corta"));
    setEnviando(true);
    setError(null);
    try {
      await authApi.cambiarPassword(actual, nueva);
      actualizarUsuario({ debeCambiarPassword: false });
      navigate("/", { replace: true });
    } catch (err) {
      setError(mensajeDeError(t, err));
    } finally {
      setEnviando(false);
    }
  };

  return (
    <section>
      <form className="card form" onSubmit={(e) => void alEnviar(e)}>
        <h1>{t("password.titulo")}</h1>
        {obligatoria && (
          <p className="aviso">{t("password.temporal")}</p>
        )}
        <label>
          {t("password.actual")}
          <input
            type="password"
            value={actual}
            onChange={(e) => setActual(e.target.value)}
            autoComplete="current-password"
            required
          />
        </label>
        <label>
          {t("password.nueva")}
          <input
            type="password"
            value={nueva}
            onChange={(e) => setNueva(e.target.value)}
            autoComplete="new-password"
            required
          />
        </label>
        <label>
          {t("password.repetir")}
          <input
            type="password"
            value={repetida}
            onChange={(e) => setRepetida(e.target.value)}
            autoComplete="new-password"
            required
          />
        </label>
        {error && <p className="error">{error}</p>}
        <button type="submit" disabled={enviando}>
          {enviando ? t("comun.guardando") : t("comun.guardar")}
        </button>
      </form>
    </section>
  );
}
