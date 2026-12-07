import { useAuth } from "../../features/auth/AuthProvider";
import { useEmprendimientos } from "../api/consultas";
import { useT } from "../i18n";

// Filtro por emprendedor. A un emprendedor no se le muestra: la API ya le
// filtra todo a lo suyo. Un Lonco ve solo los de sus comunidades.
export function SelectorEmprendimiento({
  valor,
  onCambio,
  todos,
  requerido = false,
}: {
  valor: number | undefined;
  onCambio: (id: number | undefined) => void;
  todos?: string;
  requerido?: boolean;
}) {
  const { usuario } = useAuth();
  const { t } = useT();
  const propio = usuario?.rol.alcance === "propio";
  const { data = [] } = useEmprendimientos(!propio);
  if (propio) return null;
  return (
    <label>
      {t("comun.emprendedor")}
      <select value={valor ?? ""} required={requerido} onChange={(e) => onCambio(e.target.value ? Number(e.target.value) : undefined)}>
        <option value="">{requerido ? t("comun.elegiUno") : (todos ?? t("comun.todos"))}</option>
        {data
          .filter((e) => e.activo || e.id === valor)
          .map((e) => (
            <option key={e.id} value={e.id}>
              {e.codigo} · {e.nombre}
            </option>
          ))}
      </select>
    </label>
  );
}
