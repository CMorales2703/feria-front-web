import { fechaCorta } from "../../shared/ui/hooks";
import { useT } from "../../shared/i18n";
import type { Historia } from "./api";
import { SECCIONES } from "./preguntas";

// La historia ya cargada, de solo lectura.
export function VerHistoria({ historia }: { historia: Historia }) {
  const { t } = useT();
  const r = historia.respuestas!;
  return (
    <div className="form-historia">
      {SECCIONES.map((s) => (
        <section key={s.titulo} className="card seccion-historia">
          <h2>{t(s.titulo)}</h2>
          {s.preguntas.map((p) => (
            <div key={p.campo} className="respuesta-historia">
              <h3>{t(p.texto)}</h3>
              <p>{r[p.campo]}</p>
            </div>
          ))}
        </section>
      ))}
      <p className="ayuda">
        {historia.cargadaEn && t("historia.cargadaEl", { fecha: fechaCorta(historia.cargadaEn), nombre: historia.cargadaPor ?? "" })}
        {historia.editadaEn && <> · {t("historia.editadaEl", { fecha: fechaCorta(historia.editadaEn), nombre: historia.editadaPor ?? "" })}</>}
      </p>
    </div>
  );
}
