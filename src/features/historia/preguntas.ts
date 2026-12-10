import type { Clave } from "../../shared/i18n";

// Cuestionario "Presentación de mi emprendimiento" (antes un Google Form), con
// las mismas preguntas y el mismo orden. Los datos personales no van: se cargan
// al dar de alta al usuario.
export const CAMPOS = [
  "nombreEmprendimiento",
  "nacimiento",
  "productos",
  "simbologia",
  "proposito",
  "historia",
  "identidad",
  "saberes",
  "proceso",
] as const;

export type Campo = (typeof CAMPOS)[number];
export type Respuestas = Record<Campo, string>;

export type Seccion = { titulo: Clave; preguntas: { campo: Campo; texto: Clave; corta?: boolean }[] };

export const SECCIONES: Seccion[] = [
  {
    titulo: "historia.seccion.identidad",
    preguntas: [
      { campo: "nombreEmprendimiento", texto: "historia.p.nombreEmprendimiento", corta: true },
      { campo: "nacimiento", texto: "historia.p.nacimiento" },
      { campo: "productos", texto: "historia.p.productos" },
      { campo: "simbologia", texto: "historia.p.simbologia" },
    ],
  },
  {
    titulo: "historia.seccion.proposito",
    preguntas: [{ campo: "proposito", texto: "historia.p.proposito" }],
  },
  {
    titulo: "historia.seccion.origen",
    preguntas: [
      { campo: "historia", texto: "historia.p.historia" },
      { campo: "identidad", texto: "historia.p.identidad" },
      { campo: "saberes", texto: "historia.p.saberes" },
      { campo: "proceso", texto: "historia.p.proceso" },
    ],
  },
];

export const vacias = (nombre = ""): Respuestas =>
  Object.fromEntries(CAMPOS.map((c) => [c, c === "nombreEmprendimiento" ? nombre : ""])) as Respuestas;
