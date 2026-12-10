import { useNavigate } from "react-router";
import { postJson } from "../../shared/api/client";
import { MensajeError } from "../../shared/ui/Error";
import { useGuardar } from "../../shared/ui/hooks";
import { useT } from "../../shared/i18n";
import { useAuth } from "../auth/AuthProvider";
import { useMiHistoria } from "./api";
import { FormularioHistoria } from "./FormularioHistoria";
import { vacias, type Respuestas } from "./preguntas";
import { VerHistoria } from "./VerHistoria";

// "Mi historia": el emprendedor la carga una sola vez; después la ve de solo
// lectura (si hay que corregir algo, lo hace el Pewtun).
export function MiHistoriaPage() {
  const { usuario } = useAuth();
  const { t } = useT();
  const navegar = useNavigate();
  const { data, error, isLoading } = useMiHistoria(!!usuario?.emprendimiento);
  const guardar = useGuardar((r: Respuestas) => postJson("/historias/mia", r), [["historias"]]);

  if (!usuario?.emprendimiento) return <p>{t("historia.sinEmprendimiento")}</p>;
  return (
    <section>
      <h1>{t("historia.titulo")}</h1>
      <p className="ayuda">{t("historia.intro")}</p>
      <MensajeError error={error} />
      {isLoading && <p className="cargando">{t("comun.cargando")}</p>}
      {data && data.respuestas && (
        <>
          <p className="aviso">{t("historia.soloLectura")}</p>
          <VerHistoria historia={data} />
        </>
      )}
      {data && !data.respuestas && (
        <FormularioHistoria
          inicial={vacias(usuario.emprendimiento.nombre)}
          pendiente={guardar.isPending}
          error={guardar.error}
          accion={t("historia.enviar")}
          primeraCarga
          onGuardar={(r) => guardar.mutate(r)}
          onCancelar={() => navegar("/")}
        />
      )}
    </section>
  );
}
