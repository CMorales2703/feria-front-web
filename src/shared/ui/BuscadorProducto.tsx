import { useDeferredValue, useState, type RefObject } from "react";
import { useProductos } from "../api/consultas";
import type { Producto } from "../api/tipos";
import { useT } from "../i18n";
import { formatCentavos } from "./format";

// Comunidad (3 letras) + emprendedor (3 dígitos) + producto (6 dígitos): MAP007000123.
export const CODIGO_PRODUCTO = /^[A-Z]{3}\d{9}$/;

// Un solo campo para buscar por código (MAP007000123) o por descripción.
// Muestra hasta 8 sugerencias: flechas para moverse, Enter agrega, Escape limpia.
export function BuscadorProducto({
  onElegir,
  onCodigo,
  inputRef,
  paraCaja = false,
  autoFocus = false,
  id = "productos",
}: {
  // Devuelve true si el producto se tomó (y el campo se limpia).
  onElegir: (p: Producto) => boolean;
  // Para un código completo escaneado o tipeado. Si no se pasa, se busca en la lista.
  onCodigo?: (codigo: string) => Promise<boolean>;
  inputRef?: RefObject<HTMLInputElement | null>;
  // La caja busca en toda la feria; el resto, solo en lo que el usuario puede ver.
  paraCaja?: boolean;
  autoFocus?: boolean;
  id?: string;
}) {
  const { t } = useT();
  const [texto, setTexto] = useState("");
  const [marcado, setMarcado] = useState(0);
  const q = useDeferredValue(texto.trim());
  const { data = [], isFetching } = useProductos({ q: q.length >= 2 ? q : undefined, paraCaja });
  const lista = q.length >= 2 ? data.slice(0, 8) : [];
  const indice = Math.min(marcado, Math.max(lista.length - 1, 0));
  const abierta = q.length >= 2 && !isFetching;

  const limpiar = () => {
    setTexto("");
    setMarcado(0);
  };
  const elegir = (p: Producto | undefined) => {
    if (p && onElegir(p)) limpiar();
  };

  return (
    <>
      <label>
        {t("caja.producto")}
        <input
          ref={inputRef}
          type="search"
          className="buscador-caja"
          placeholder={t("caja.buscarPlaceholder")}
          value={texto}
          autoFocus={autoFocus}
          autoComplete="off"
          role="combobox"
          aria-expanded={abierta}
          aria-controls={`sugerencias-${id}`}
          aria-activedescendant={abierta && lista[indice] ? `sugerencia-${id}-${lista[indice].id}` : undefined}
          onChange={(e) => {
            setTexto(e.target.value);
            setMarcado(0);
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setMarcado((i) => Math.min(i + 1, lista.length - 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setMarcado((i) => Math.max(i - 1, 0));
            } else if (e.key === "Escape") {
              limpiar();
            } else if (e.key === "Enter") {
              e.preventDefault();
              const cod = texto.trim().toUpperCase();
              if (CODIGO_PRODUCTO.test(cod) && onCodigo) void onCodigo(cod).then((ok) => ok && limpiar());
              else if (CODIGO_PRODUCTO.test(cod) && lista.find((p) => p.codigo === cod)) elegir(lista.find((p) => p.codigo === cod));
              else elegir(lista[indice]);
            }
          }}
        />
      </label>
      {abierta && (
        <ul className="sugerencias" id={`sugerencias-${id}`} role="listbox">
          {lista.length === 0 && <li className="sin-resultados">{t("caja.sinResultados", { q })}</li>}
          {lista.map((p, i) => (
            <li
              key={p.id}
              id={`sugerencia-${id}-${p.id}`}
              role="option"
              aria-selected={i === indice}
              className={i === indice ? "marcada" : ""}
              onMouseEnter={() => setMarcado(i)}
              onMouseDown={(e) => {
                e.preventDefault(); // que el input no pierda el foco
                elegir(p);
              }}
            >
              <span>
                <strong>{p.codigo}</strong> · {p.descripcion}
                <br />
                <small>{p.emprendimiento.nombre}</small>
              </span>
              {p.stock !== undefined && <span className={`chip-stock ${p.stock <= 0 ? "sin" : ""}`}>{t("caja.enStock", { n: p.stock })}</span>}
              <span className="sugerencia-precio">{formatCentavos(p.precioCentavos)}</span>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
