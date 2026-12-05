import { useMutation, useQueryClient, type QueryKey } from "@tanstack/react-query";

// Mutación que, al terminar bien, refresca las consultas indicadas.
export function useGuardar<TVars, TRes>(fn: (v: TVars) => Promise<TRes>, invalidar: QueryKey[]) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => Promise.all(invalidar.map((k) => qc.invalidateQueries({ queryKey: k }))),
  });
}

export const hoy = () => {
  const d = new Date(Date.now() - 3 * 3600_000);
  return d.toISOString().slice(0, 10);
};

// "2026-12-05" → "05/12/2026"
export const fechaCorta = (iso: string) => iso.slice(0, 10).split("-").reverse().join("/");
