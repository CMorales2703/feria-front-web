import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "../../shared/api/client";
import type { Respuestas } from "./preguntas";

export type Historia = {
  emprendimiento: { id: number; codigo: string; nombre: string; comunidad: string };
  // null = todavía no la cargó.
  respuestas: Respuestas | null;
  cargadaPor: string | null;
  cargadaEn: string | null;
  editadaPor: string | null;
  editadaEn: string | null;
};

export const useMiHistoria = (habilitado: boolean) =>
  useQuery({ queryKey: ["historias", "mia"], queryFn: () => apiFetch<Historia>("/historias/mia"), enabled: habilitado });

export const useHistorias = () =>
  useQuery({ queryKey: ["historias", "todas"], queryFn: () => apiFetch<{ data: Historia[] }>("/historias").then((r) => r.data) });
