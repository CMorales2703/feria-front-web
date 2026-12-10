import { useState } from "react";
import { createPortal } from "react-dom";
import { useLocation } from "react-router";
import { postJson } from "../../shared/api/client";
import { useGuardar } from "../../shared/ui/hooks";
import { useT } from "../../shared/i18n";
import { useAuth } from "../auth/AuthProvider";
import { useMiHistoria } from "./api";
import { FormularioHistoria } from "./FormularioHistoria";
import { vacias, type Respuestas } from "./preguntas";

const clave = (id: number) => `feria-historia-pospuesta-${id}`;

// Al entrar, si el emprendedor todavía no cargó su historia, se abre el
// formulario. Si lo cierra, no se vuelve a abrir solo en esta sesión del
// navegador (queda el punto en "Mi historia").
export function HistoriaAlEntrar() {
  const { usuario, puede } = useAuth();
  const { t } = useT();
  const { pathname } = useLocation();
  const habilitado = !!usuario?.emprendimiento && puede("historias.cargar");
  const { data } = useMiHistoria(habilitado);
  const [cerrado, setCerrado] = useState(() => !!usuario && sessionStorage.getItem(clave(usuario.id)) === "1");
  const guardar = useGuardar((r: Respuestas) => postJson("/historias/mia", r), [["historias"]]);

  if (!habilitado || !usuario?.emprendimiento || !data || data.respuestas || cerrado) return null;
  if (pathname === "/mi-historia" || pathname === "/cambiar-password") return null;
  const cerrar = () => {
    sessionStorage.setItem(clave(usuario.id), "1");
    setCerrado(true);
  };

  return createPortal(
    <div className="modal-fondo" role="presentation">
      <div className="modal modal-historia" role="dialog" aria-modal="true" aria-labelledby="historia-titulo">
        <h2 id="historia-titulo">{t("historia.titulo")}</h2>
        <p className="ayuda">{t("historia.intro")}</p>
        <FormularioHistoria
          inicial={vacias(usuario.emprendimiento.nombre)}
          pendiente={guardar.isPending}
          error={guardar.error}
          accion={t("historia.enviar")}
          primeraCarga
          onGuardar={(r) => guardar.mutate(r)}
          onCancelar={cerrar}
        />
      </div>
    </div>,
    document.body,
  );
}
