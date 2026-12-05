import { useInfiniteQuery } from "@tanstack/react-query";
import { apiFetch } from "../../shared/api/client";
import type { EventoAuditoria } from "../../shared/api/tipos";
import { MensajeError } from "../../shared/ui/Error";

export function AuditoriaPage() {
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
      <h1>Auditoría</h1>
      <MensajeError error={error} />
      <div className="card tabla-scroll">
        <table className="tabla">
          <thead>
            <tr>
              <th>Cuándo</th>
              <th>Quién</th>
              <th>Acción</th>
              <th>Sobre</th>
              <th>Detalle</th>
              <th>IP</th>
            </tr>
          </thead>
          <tbody>
            {eventos.map((e) => (
              <tr key={e.id}>
                <td>{new Date(e.creadoEn).toLocaleString("es-AR")}</td>
                <td>{e.usuarioNombre ?? "-"}</td>
                <td>{e.accion}</td>
                <td>{e.entidad ? `${e.entidad} ${e.entidadId ?? ""}` : ""}</td>
                <td className="detalle-json">{e.despues ? JSON.stringify(e.despues) : ""}</td>
                <td>{e.ip}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {hasNextPage && (
        <button className="secundario" disabled={isFetchingNextPage} onClick={() => void fetchNextPage()}>
          Ver más
        </button>
      )}
    </section>
  );
}
