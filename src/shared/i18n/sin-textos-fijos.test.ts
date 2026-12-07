// Todo texto que ve el usuario tiene que salir de una clave de i18n (t("...")).
// Este test recorre el código y falla si encuentra texto escrito a mano en un
// componente: texto entre etiquetas, placeholder/title/aria-label/alt con
// palabras, o strings con frases. Si algo es un dato y no un texto (un código
// de ejemplo, un id), que no tenga palabras en minúscula y no lo marca.
import ts from "typescript";
import { describe, expect, it } from "vitest";

// Todos los componentes de src, como texto (lo arma Vite al correr el test).
const FUENTES = import.meta.glob<string>(["../../**/*.tsx", "!../../**/*.test.tsx"], { query: "?raw", import: "default", eager: true });
const ATRIBUTOS = new Set(["placeholder", "title", "aria-label", "alt", "label", "titulo", "detalle", "accion", "todos"]);
const PALABRA = /[a-záéíóúñ]{3,}/;
const FRASE = /[a-záéíóúñ]{2,} [a-záéíóúñ]{2,}/i;
// Claves de i18n, ids y rutas armadas con template: "dia.${d}", "sugerencia-${id}".
const TECNICO = /^[A-Za-z0-9._\-/?=&#]*$/;

function textosFijos(archivo: string, codigo: string): string[] {
  const src = ts.createSourceFile(archivo, codigo, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const hallados: string[] = [];
  const marcar = (n: ts.Node, txt: string) =>
    hallados.push(`${archivo.replace("../../", "")}:${src.getLineAndCharacterOfPosition(n.getStart()).line + 1} ${txt.trim().slice(0, 80)}`);
  const visitar = (n: ts.Node) => {
    if (ts.isJsxText(n) && PALABRA.test(n.text)) marcar(n, n.text);
    if (ts.isJsxAttribute(n) && ATRIBUTOS.has(n.name.getText()) && n.initializer && ts.isStringLiteral(n.initializer) && PALABRA.test(n.initializer.text)) {
      marcar(n, n.getText());
    }
    if ((ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n)) && FRASE.test(n.text)) {
      const padre = n.parent;
      const esExcepcion = ts.isNewExpression(padre) && padre.expression.getText() === "Error"; // errores de programación
      if (!ts.isImportDeclaration(padre) && !ts.isJsxAttribute(padre) && !esExcepcion) marcar(n, n.text);
    }
    if (ts.isTemplateExpression(n)) {
      const literal = [n.head.text, ...n.templateSpans.map((s) => s.literal.text)].join("");
      const enClase = ts.isJsxExpression(n.parent) && ts.isJsxAttribute(n.parent.parent) && n.parent.parent.name.getText() === "className";
      if (PALABRA.test(literal) && !TECNICO.test(literal.trim()) && !enClase) marcar(n, n.getText());
    }
    ts.forEachChild(n, visitar);
  };
  visitar(src);
  return hallados;
}

describe("i18n en todas las pantallas", () => {
  it("no hay textos escritos a mano en los componentes", () => {
    const hallados = Object.entries(FUENTES).flatMap(([archivo, codigo]) => textosFijos(archivo, codigo));
    expect(Object.keys(FUENTES).length).toBeGreaterThan(20);
    expect(hallados).toEqual([]);
  });
});
