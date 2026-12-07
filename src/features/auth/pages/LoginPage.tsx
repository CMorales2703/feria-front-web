import { useState, type FormEvent } from "react";
import { Navigate, useLocation, useNavigate } from "react-router";
import { ApiError } from "../../../shared/api/client";
import { useAuth } from "../AuthProvider";
import { Logo } from "../../../shared/ui/Logo";
import { useT } from "../../../shared/i18n";
import { IDIOMAS, type Idioma } from "../../../shared/i18n/textos";

type EstadoNavegacion = { desde?: string; motivo?: "vencida" } | null;

export function LoginPage() {
  const { estado, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const nav = location.state as EstadoNavegacion;

  const { t, idioma, setIdioma } = useT();
  const [usuario, setUsuario] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  if (estado.tipo === "logueado") return <Navigate to={nav?.desde ?? "/"} replace />;

  const alEnviar = async (e: FormEvent) => {
    e.preventDefault();
    setEnviando(true);
    setError(null);
    try {
      const u = await login(usuario, password);
      navigate(u.debeCambiarPassword ? "/cambiar-password" : (nav?.desde ?? "/"), { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t("login.sinConexion"));
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="pantalla-login">
      <form className="card form" onSubmit={(e) => void alEnviar(e)}>
        <h1 className="logo-login">
          <Logo />
        </h1>
        {nav?.motivo === "vencida" && <p className="aviso">{t("login.vencida")}</p>}
        <label>
          {t("login.usuario")}
          <input
            value={usuario}
            onChange={(e) => setUsuario(e.target.value)}
            autoComplete="username"
            autoCapitalize="none"
            autoFocus
            required
          />
        </label>
        <label>
          {t("login.password")}
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            required
          />
        </label>
        {/* Siempre está, aunque vacío: así el error no empuja el formulario al aparecer. */}
        <p className="error lugar-error" role="alert">
          {error}
        </p>
        <button type="submit" disabled={enviando}>
          {enviando ? t("login.entrando") : t("login.entrar")}
        </button>
        <label className="idioma-login">
          {t("idioma.elegir")}
          <select value={idioma} onChange={(e) => setIdioma(e.target.value as Idioma)}>
            {(Object.keys(IDIOMAS) as Idioma[]).map((i) => (
              <option key={i} value={i}>
                {IDIOMAS[i]["idioma.nombre"]}
              </option>
            ))}
          </select>
        </label>
      </form>
    </div>
  );
}
