import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router";
import { ApiError } from "../../../shared/api/client";
import { authApi } from "../api";
import { useAuth } from "../AuthProvider";

export function CambiarPasswordPage() {
  const { usuario, actualizarUsuario } = useAuth();
  const navigate = useNavigate();
  const [actual, setActual] = useState("");
  const [nueva, setNueva] = useState("");
  const [repetida, setRepetida] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const obligatoria = usuario?.debeCambiarPassword ?? false;

  const alEnviar = async (e: FormEvent) => {
    e.preventDefault();
    if (nueva !== repetida) return setError("Las contraseñas nuevas no coinciden");
    if (nueva.length < 10) return setError("La contraseña nueva tiene que tener al menos 10 caracteres");
    setEnviando(true);
    setError(null);
    try {
      await authApi.cambiarPassword(actual, nueva);
      actualizarUsuario({ debeCambiarPassword: false });
      navigate("/", { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "No se pudo conectar con el servidor");
    } finally {
      setEnviando(false);
    }
  };

  return (
    <section>
      <form className="card form" onSubmit={(e) => void alEnviar(e)}>
        <h1>Cambiar contraseña</h1>
        {obligatoria && (
          <p className="aviso">Entraste con una contraseña temporal. Elegí una nueva para continuar.</p>
        )}
        <label>
          Contraseña actual
          <input
            type="password"
            value={actual}
            onChange={(e) => setActual(e.target.value)}
            autoComplete="current-password"
            required
          />
        </label>
        <label>
          Contraseña nueva (mínimo 10 caracteres)
          <input
            type="password"
            value={nueva}
            onChange={(e) => setNueva(e.target.value)}
            autoComplete="new-password"
            required
          />
        </label>
        <label>
          Repetí la nueva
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
          {enviando ? "Guardando…" : "Guardar"}
        </button>
      </form>
    </section>
  );
}
