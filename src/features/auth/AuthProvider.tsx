import { useQueryClient } from "@tanstack/react-query";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { EVENTO_SESION_VENCIDA } from "../../shared/api/client";
import { useT, type Idioma } from "../../shared/i18n";
import { authApi, type Permiso, type Sesion, type Usuario } from "./api";

type Estado =
  | { tipo: "cargando" }
  | { tipo: "anonimo"; motivo?: "vencida" }
  | { tipo: "logueado"; sesion: Sesion };

type AuthContexto = {
  estado: Estado;
  usuario: Usuario | null;
  // Solo para mostrar u ocultar cosas. La API decide.
  puede: (permiso: Permiso) => boolean;
  login: (usuario: string, password: string) => Promise<Usuario>;
  logout: () => Promise<void>;
  renovar: () => Promise<void>;
  // Para cuando la sesión vence sola (cuenta regresiva en 0).
  marcarVencida: () => void;
  // Para actualizar datos del usuario sin pedir /me (ej: después de cambiar la contraseña).
  actualizarUsuario: (cambios: Partial<Usuario>) => void;
  // Cambia el idioma de la pantalla y, con sesión, lo guarda en el perfil.
  elegirIdioma: (idioma: Idioma) => void;
};

const Contexto = createContext<AuthContexto | null>(null);

// Las pestañas abiertas se avisan entre sí: si en una salís o renovás, las demás
// se enteran sin esperar al próximo request.
type MensajeCanal = { tipo: "logueado"; sesion: Sesion } | { tipo: "anonimo" };
const crearCanal = () =>
  typeof BroadcastChannel === "undefined" ? null : new BroadcastChannel("feria-sesion");

export function AuthProvider({ children }: { children: ReactNode }) {
  const [estado, setEstado] = useState<Estado>({ tipo: "cargando" });
  const queryClient = useQueryClient();
  const canal = useRef<BroadcastChannel | null>(null);
  const { idioma, setIdioma } = useT();
  const idiomaActual = useRef(idioma);
  idiomaActual.current = idioma;

  const aplicar = useCallback(
    (nuevo: Estado, avisarOtrasPestanas = true) => {
      setEstado(nuevo);
      if (nuevo.tipo === "anonimo") queryClient.clear(); // nada de datos del usuario anterior
      if (avisarOtrasPestanas && nuevo.tipo !== "cargando") {
        const mensaje: MensajeCanal =
          nuevo.tipo === "logueado" ? { tipo: "logueado", sesion: nuevo.sesion } : { tipo: "anonimo" };
        canal.current?.postMessage(mensaje);
      }
    },
    [queryClient],
  );

  // Al abrir la app: ¿hay una sesión válida en la cookie?
  useEffect(() => {
    authApi
      .me()
      .then((sesion) => aplicar({ tipo: "logueado", sesion }, false))
      .catch(() => aplicar({ tipo: "anonimo" }, false));
  }, [aplicar]);

  useEffect(() => {
    canal.current = crearCanal();
    if (canal.current) {
      canal.current.onmessage = (e: MessageEvent<MensajeCanal>) => aplicar(e.data, false);
    }
    const alVencer = () =>
      setEstado((actual) => {
        if (actual.tipo !== "logueado") return actual;
        queryClient.clear();
        return { tipo: "anonimo", motivo: "vencida" };
      });
    window.addEventListener(EVENTO_SESION_VENCIDA, alVencer);
    return () => {
      canal.current?.close();
      window.removeEventListener(EVENTO_SESION_VENCIDA, alVencer);
    };
  }, [aplicar, queryClient]);

  // Al iniciar sesión manda el idioma del perfil (y queda guardado en el
  // dispositivo para el próximo login). Si el usuario nunca eligió, se guarda
  // en su perfil el que está viendo ahora.
  const usuarioId = estado.tipo === "logueado" ? estado.sesion.usuario.id : null;
  const idiomaPerfil = estado.tipo === "logueado" ? estado.sesion.usuario.idioma : null;
  useEffect(() => {
    if (usuarioId === null) return;
    if (idiomaPerfil) {
      setIdioma(idiomaPerfil);
    } else {
      const actual = idiomaActual.current;
      authApi
        .guardarIdioma(actual)
        .then(() =>
          setEstado((e) =>
            e.tipo === "logueado" && e.sesion.usuario.id === usuarioId
              ? { ...e, sesion: { ...e.sesion, usuario: { ...e.sesion.usuario, idioma: actual } } }
              : e,
          ),
        )
        .catch(() => undefined); // si falla, se reintenta en el próximo login
    }
    // Solo al cambiar de usuario o de idioma del perfil.
  }, [usuarioId, idiomaPerfil, setIdioma]);

  const valor = useMemo<AuthContexto>(
    () => ({
      estado,
      usuario: estado.tipo === "logueado" ? estado.sesion.usuario : null,
      puede: (permiso) => estado.tipo === "logueado" && estado.sesion.permisos.includes(permiso),
      login: async (usuario, password) => {
        await authApi.login(usuario, password);
        const sesion = await authApi.me();
        aplicar({ tipo: "logueado", sesion });
        return sesion.usuario;
      },
      logout: async () => {
        await authApi.logout().catch(() => undefined); // salir siempre funciona en la pantalla
        aplicar({ tipo: "anonimo" });
      },
      renovar: async () => {
        const sesion = await authApi.refresh();
        aplicar({ tipo: "logueado", sesion });
      },
      marcarVencida: () => aplicar({ tipo: "anonimo", motivo: "vencida" }),
      actualizarUsuario: (cambios) =>
        setEstado((actual) =>
          actual.tipo === "logueado"
            ? { ...actual, sesion: { ...actual.sesion, usuario: { ...actual.sesion.usuario, ...cambios } } }
            : actual,
        ),
      elegirIdioma: (nuevo) => {
        setIdioma(nuevo);
        if (estado.tipo !== "logueado") return;
        authApi
          .guardarIdioma(nuevo)
          .then(() =>
            setEstado((e) =>
              e.tipo === "logueado" ? { ...e, sesion: { ...e.sesion, usuario: { ...e.sesion.usuario, idioma: nuevo } } } : e,
            ),
          )
          .catch(() => undefined); // queda al menos en este dispositivo
      },
    }),
    [estado, aplicar, setIdioma],
  );

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useAuth() {
  const contexto = useContext(Contexto);
  if (!contexto) throw new Error("useAuth tiene que usarse dentro de <AuthProvider>");
  return contexto;
}
