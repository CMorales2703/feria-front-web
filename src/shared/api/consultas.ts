import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "./client";
import type { Comunidad, Emprendimiento, Producto } from "./tipos";

// Consultas que usan varias pantallas.
export const useEmprendimientos = (habilitado = true) =>
  useQuery({
    queryKey: ["emprendimientos"],
    queryFn: () => apiFetch<{ data: Emprendimiento[] }>("/emprendimientos").then((r) => r.data),
    enabled: habilitado,
  });

export const useComunidades = (habilitado = true) =>
  useQuery({
    queryKey: ["comunidades"],
    queryFn: () => apiFetch<{ data: Comunidad[] }>("/comunidades").then((r) => r.data),
    enabled: habilitado,
  });

// paraCaja: busca en toda la feria (la caja vende productos de todas las comunidades).
export const useProductos = (params: { q?: string; emprendimientoId?: number; incluirInactivos?: boolean; paraCaja?: boolean } = {}) => {
  const qs = new URLSearchParams();
  if (params.q) qs.set("q", params.q);
  if (params.paraCaja) qs.set("paraCaja", "true");
  if (params.emprendimientoId) qs.set("emprendimientoId", String(params.emprendimientoId));
  if (params.incluirInactivos) qs.set("incluirInactivos", "true");
  return useQuery({
    queryKey: ["productos", params],
    queryFn: () => apiFetch<{ data: Producto[] }>(`/productos?${qs}`).then((r) => r.data),
  });
};

export const query = (o: Record<string, string | number | boolean | undefined | null>) => {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(o)) if (v !== undefined && v !== null && v !== "") qs.set(k, String(v));
  return qs.toString();
};
