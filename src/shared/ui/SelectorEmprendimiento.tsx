import { useAuth } from "../../features/auth/AuthProvider";
import { useEmprendimientos } from "../api/consultas";

// Filtro por emprendimiento. Si el usuario está atado a uno, no se muestra:
// la API ya le filtra todo a lo suyo.
export function SelectorEmprendimiento({
  valor,
  onCambio,
  todos = "Todos",
  requerido = false,
}: {
  valor: number | undefined;
  onCambio: (id: number | undefined) => void;
  todos?: string;
  requerido?: boolean;
}) {
  const { usuario } = useAuth();
  const { data = [] } = useEmprendimientos(!usuario?.emprendimiento);
  if (usuario?.emprendimiento) return null;
  return (
    <label>
      Emprendimiento
      <select value={valor ?? ""} required={requerido} onChange={(e) => onCambio(e.target.value ? Number(e.target.value) : undefined)}>
        <option value="">{requerido ? "Elegí uno" : todos}</option>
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
