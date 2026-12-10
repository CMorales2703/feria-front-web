import { useState } from "react";
import { putJson } from "../../shared/api/client";
import { MensajeError } from "../../shared/ui/Error";
import { useGuardar } from "../../shared/ui/hooks";
import { useT } from "../../shared/i18n";
import { useHistorias, type Historia } from "./api";
import { FormularioHistoria } from "./FormularioHistoria";
import { vacias, type Respuestas } from "./preguntas";
import { VerHistoria } from "./VerHistoria";

// Pewtun: historias de todos los emprendimientos. Puede verlas, cargar las
// que faltan y corregir las cargadas.
export function HistoriasPage() {
  const { t } = useT();
  const { data = [], error, isLoading } = useHistorias();
  const [abierta, setAbierta] = useState<{ h: Historia; editando: boolean } | null>(null);
  const guardar = useGuardar(
    ({ id, r }: { id: number; r: Respuestas }) => putJson(`/historias/${id}`, r),
    [["historias"]],
  );

  if (abierta) {
    const { h, editando } = abierta;
    return (
      <section>
        <div className="encabezado">
          <h1>
            {h.emprendimiento.nombre} <small className="ayuda">{h.emprendimiento.codigo}</small>
          </h1>
          <button className="secundario" onClick={() => setAbierta(null)}>
            {t("comun.volver")}
          </button>
        </div>
        {editando ? (
          <FormularioHistoria
            inicial={h.respuestas ?? vacias(h.emprendimiento.nombre)}
            pendiente={guardar.isPending}
            error={guardar.error}
            accion={t("comun.guardar")}
            onGuardar={(r) => guardar.mutate({ id: h.emprendimiento.id, r }, { onSuccess: () => setAbierta(null) })}
            onCancelar={() => setAbierta(null)}
          />
        ) : (
          <>
            <p>
              <button onClick={() => setAbierta({ h, editando: true })}>{t("comun.editar")}</button>
            </p>
            <VerHistoria historia={h} />
          </>
        )}
      </section>
    );
  }

  return (
    <section>
      <h1>{t("historia.tituloTodas")}</h1>
      <MensajeError error={error} />
      {isLoading && <p className="cargando">{t("comun.cargando")}</p>}
      <div className="card tabla-scroll">
        <table className="tabla">
          <thead>
            <tr>
              <th>{t("comun.codigo")}</th>
              <th>{t("comun.emprendedor")}</th>
              <th>{t("historia.comunidad")}</th>
              <th>{t("historia.estado")}</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {data.map((h) => (
              <tr key={h.emprendimiento.id}>
                <td>{h.emprendimiento.codigo}</td>
                <td>{h.emprendimiento.nombre}</td>
                <td>{h.emprendimiento.comunidad}</td>
                <td>
                  {h.respuestas ? t("historia.cargada") : <span className="etiqueta-pendiente">{t("historia.pendiente")}</span>}
                </td>
                <td className="acciones">
                  {h.respuestas ? (
                    <button className="secundario chico" onClick={() => setAbierta({ h, editando: false })}>
                      {t("historia.ver")}
                    </button>
                  ) : (
                    <button className="secundario chico" onClick={() => setAbierta({ h, editando: true })}>
                      {t("historia.cargar")}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
