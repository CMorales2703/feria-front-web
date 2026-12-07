import { useInfiniteQuery } from "@tanstack/react-query";
import { apiFetch } from "../../shared/api/client";
import type { EventoAuditoria } from "../../shared/api/tipos";
import { MensajeError } from "../../shared/ui/Error";
import { textoOpcional, useT } from "../../shared/i18n";

export function AuditoriaPage() {
  const { t, locale } = useT();
  const { data, error, fetchNextPage, hasNextPage, isFetchingNextPage } = useInfiniteQuery({
    queryKey: ["auditoria"],
    initialPageParam: null as number | null,
    queryFn: ({ pageParam }) =>
      apiFetch<{ data: EventoAuditoria[]; siguiente: number | null }>(`/auditoria?limite=100${pageParam ? `&antesDeId=${pageParam}` : ""}`),
    getNextPageParam: (ultima) => ultima.siguiente,
  });
  const eventos = data?.pages.flatMap((p) => p.data) ?? [];
  return (
    <section>
      <h1>{t("auditoria.titulo")}</h1>
      <MensajeError error={error} />
      <div className="card tabla-scroll">
        <table className="tabla">
          <thead>
            <tr>
              <th>{t("auditoria.cuando")}</th>
              <th>{t("auditoria.quien")}</th>
              <th>{t("auditoria.accion")}</th>
              <th>{t("auditoria.sobre")}</th>
              <th>{t("auditoria.detalle")}</th>
              <th>{t("auditoria.ip")}</th>
            </tr>
          </thead>
          <tbody>
            {eventos.map((e) => (
              <tr key={e.id}>
                <td>{new Date(e.creadoEn).toLocaleString(locale)}</td>
                <td>{e.usuarioNombre ?? "-"}</td>
                <td title={e.accion}>{textoOpcional(t, `auditoria.accion.${e.accion}`, e.accion)}</td>
                <td>{e.entidad ? `${textoOpcional(t, `auditoria.entidad.${e.entidad}`, e.entidad)} ${e.entidadId ?? ""}` : ""}</td>
                <td className="detalle-json">{e.despues ? JSON.stringify(e.despues) : ""}</td>
                <td>{e.ip}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {hasNextPage && (
        <button className="secundario" disabled={isFetchingNextPage} onClick={() => void fetchNextPage()}>
          {t("comun.verMas")}
        </button>
      )}
    </section>
  );
}
