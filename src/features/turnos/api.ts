import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "../../shared/api/client";

export type TurnoMT = "M" | "T";
export type EstadoTurno = "anotado" | "asignado" | "presente" | "ausente";

export type Inscripcion = {
  id: number;
  fecha: string;
  turno: TurnoMT;
  estado: EstadoTurno;
  usuario: { id: number; nombre: string; emprendimiento: string | null };
  confirmadoEn: string | null;
};

export type Semana = {
  desde: string;
  hasta: string;
  hoy: string;
  turnoActual: TurnoMT;
  dias: { fecha: string; M: Inscripcion[]; T: Inscripcion[] }[];
};

export type TurnosHoy = { fecha: string; turnoActual: TurnoMT; mios: Inscripcion[]; puedeVender: boolean };

export const useSemana = (fecha: string) =>
  useQuery({
    queryKey: ["turnos", "semana", fecha],
    queryFn: () => apiFetch<Semana>(`/turnos/semana?fecha=${fecha}`),
  });

export const useTurnosHoy = (habilitado = true) =>
  useQuery({
    queryKey: ["turnos", "hoy"],
    queryFn: () => apiFetch<TurnosHoy>("/turnos/hoy"),
    enabled: habilitado,
    // Si cambia de turno (14 h) con la pantalla abierta, se entera solo.
    refetchInterval: 5 * 60_000,
  });

export const NOMBRE_TURNO: Record<TurnoMT, string> = { M: "Mañana", T: "Tarde" };
export const NOMBRE_ESTADO: Record<EstadoTurno, string> = {
  anotado: "Anotado",
  asignado: "Cajero",
  presente: "Fue",
  ausente: "No fue",
};
