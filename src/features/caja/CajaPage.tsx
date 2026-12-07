import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useDeferredValue, useRef, useState, type RefObject } from "react";
import { apiFetch, postJson } from "../../shared/api/client";
import { useProductos } from "../../shared/api/consultas";
import type { Producto } from "../../shared/api/tipos";
import { MensajeError } from "../../shared/ui/Error";
import { formatCentavos } from "../../shared/ui/format";
import { Link } from "react-router";
import { useAuth } from "../auth/AuthProvider";
import { useTurnosHoy } from "../turnos/api";
import { mensajeDeError, useT } from "../../shared/i18n";

// Hoja "Ventas" de la planilla, pero como caja (igual que la de Pachakuti):
// se busca o escanea el producto, se arma la venta y se cobra desde el pie,
// que queda fijo abajo. Los precios que se ven son una cuenta del front; al
// cobrar solo viajan códigos y cantidades, y la API calcula el total real.

type Linea = { producto: Producto; cantidad: string };

// "" o algo que no es un entero de 1 a 1000 → null.
function leerCantidad(texto: string): number | null {
  const n = Number(texto.trim());
  return texto.trim() !== "" && Number.isInteger(n) && n >= 1 && n <= 1000 ? n : null;
}

// Un emprendedor cobra solo en el turno que confirmó (la API lo vuelve a
// verificar en cada venta). Quien ve toda la feria (Pewtun) cobra siempre.
export function CajaPage() {
  const { usuario } = useAuth();
  const { t } = useT();
  const conTurno = usuario?.rol.alcance !== "todo";
  const { data, isLoading } = useTurnosHoy(conTurno);
  if (!conTurno) return <CajaAbierta />;
  if (isLoading || !data) return <p className="cargando">{t("comun.cargando")}</p>;
  if (data.puedeVender) return <CajaAbierta />;
  const asignado = data.mios.find((t) => t.estado === "asignado" && t.turno === data.turnoActual);
  return (
    <section>
      <h1>{t("menu.caja")}</h1>
      <div className="card">
        <p>{t("caja.cerrada", { turno: t(data.turnoActual === "M" ? "comun.manana" : "comun.tarde").toLowerCase() })}</p>
        <p>{asignado ? t("caja.teToca") : t("caja.noCajero")}</p>
        <p>
          <Link to="/turnos" className="boton">
            {t("caja.verTurnero")}
          </Link>
        </p>
      </div>
    </section>
  );
}

function CajaAbierta() {
  const { t } = useT();
  const qc = useQueryClient();
  const [lineas, setLineas] = useState<Linea[]>([]);
  const [medioPago, setMedioPago] = useState<"E" | "T">("E");
  const [tipoCliente, setTipoCliente] = useState<"" | "turista" | "residente">("");
  const [observaciones, setObservaciones] = useState("");
  const [errorCodigo, setErrorCodigo] = useState<string | null>(null);
  const [ultima, setUltima] = useState<{ id: number; totalCentavos: number; medioPago: "E" | "T" } | null>(null);
  const cantidades = useRef(new Map<number, HTMLInputElement>());
  // Lo último que se armó, para que un lector rápido no sume sobre una versión vieja.
  const lineasActuales = useRef(lineas);
  lineasActuales.current = lineas;
  const buscador = useRef<HTMLInputElement>(null);

  const calculadas = lineas.map((l) => {
    const cantidadNum = leerCantidad(l.cantidad);
    const sinStock = cantidadNum != null && l.producto.stock !== undefined && cantidadNum > l.producto.stock;
    return { ...l, cantidadNum, sinStock, subtotal: cantidadNum == null ? null : l.producto.precioCentavos * cantidadNum };
  });
  const total = calculadas.reduce((s, l) => s + (l.subtotal ?? 0), 0);

  const problemas: string[] = [];
  if (lineas.length === 0) problemas.push(t("caja.empezar"));
  if (calculadas.some((l) => l.cantidadNum == null)) problemas.push(t("caja.revisarCantidades"));
  const sinStock = calculadas.find((l) => l.sinStock);
  if (sinStock) problemas.push(t("caja.sinStockSuficiente", { codigo: sinStock.producto.codigo, n: sinStock.producto.stock ?? 0 }));

  const limpiar = () => {
    setLineas([]);
    setMedioPago("E");
    setTipoCliente("");
    setObservaciones("");
    setErrorCodigo(null);
  };

  const vender = useMutation({
    mutationFn: () =>
      postJson<{ id: number; totalCentavos: number }>("/ventas", {
        medioPago,
        tipoCliente: tipoCliente || null,
        observaciones: observaciones.trim() || null,
        items: calculadas.map((l) => ({ codigo: l.producto.codigo, cantidad: l.cantidadNum! })),
      }),
    onSuccess: (v) => {
      setUltima({ ...v, medioPago });
      limpiar();
      buscador.current?.focus();
      void qc.invalidateQueries({ queryKey: ["productos"] });
      void qc.invalidateQueries({ queryKey: ["ventas"] });
    },
  });

  // Agrega un producto ya encontrado. Si ya estaba en la venta, le suma uno.
  const sumar = (p: Producto) => {
    setErrorCodigo(null);
    setUltima(null);
    const existente = lineasActuales.current.find((l) => l.producto.id === p.id);
    const nueva = (existente ? (leerCantidad(existente.cantidad) ?? 0) : 0) + 1;
    if (p.stock !== undefined && nueva > p.stock) {
      setErrorCodigo(p.stock <= 0 ? t("caja.sinStock", { codigo: p.codigo }) : t("caja.stockInsuficiente", { codigo: p.codigo, n: p.stock }));
      return false;
    }
    const siguientes = existente
      ? lineasActuales.current.map((l) => (l.producto.id === p.id ? { producto: p, cantidad: String(nueva) } : l))
      : [...lineasActuales.current, { producto: p, cantidad: "1" }];
    lineasActuales.current = siguientes;
    setLineas(siguientes);
    return true;
  };

  // Enter con un código completo (lector o tipeo): lo busca directo, aunque no esté en la lista.
  const porCodigo = async (cod: string) => {
    try {
      return sumar(await apiFetch<Producto>(`/productos/codigo/${cod}`));
    } catch (err) {
      setErrorCodigo(mensajeDeError(t, err, "caja.noBusco"));
      return false;
    }
  };

  const cambiarCantidad = (id: number, cantidad: string) => setLineas((ls) => ls.map((x) => (x.producto.id === id ? { ...x, cantidad } : x)));

  return (
    <section className="caja con-pie">
      <h1>{t("caja.titulo")}</h1>
      {ultima && (
        <div className="card venta-ok">
          <p className="ok">
            <strong>{t("caja.ventaOk", { id: ultima.id })}</strong>{" "}
            {t("caja.ventaPor", { total: formatCentavos(ultima.totalCentavos), medio: ultima.medioPago === "E" ? t("caja.efectivoMin") : t("caja.transferenciaMin") })}
          </p>
        </div>
      )}

      <div className="card venta-actual">
        <h2>{t("caja.enEstaVenta")}</h2>
        <div className="buscador-caja-envoltorio">
          <BuscadorProducto onElegir={sumar} onCodigo={porCodigo} inputRef={buscador} />
        </div>
        <p className="error lugar-error" role="alert">
          {errorCodigo}
        </p>
        {lineas.length === 0 && <p className="detalle">{t("caja.ayudaVacia")}</p>}
        {lineas.length > 0 && (
          <table className="tabla lineas">
            <thead>
              <tr>
                <th>{t("caja.producto")}</th>
                <th className="num">{t("comun.cantidad")}</th>
                <th className="num">{t("productos.precio")}</th>
                <th className="num">{t("caja.subtotal")}</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {calculadas.map((l) => (
                <tr key={l.producto.id}>
                  <td>
                    <strong>{l.producto.codigo}</strong> · {l.producto.descripcion}
                    <span className="equivalente">{l.producto.emprendimiento.nombre}</span>
                  </td>
                  <td className="num">
                    <input
                      ref={(el) => {
                        if (el) cantidades.current.set(l.producto.id, el);
                        else cantidades.current.delete(l.producto.id);
                      }}
                      className="porcentaje"
                      value={l.cantidad}
                      onChange={(e) => cambiarCantidad(l.producto.id, e.target.value)}
                      inputMode="numeric"
                      aria-label={t("caja.cantidadDe", { codigo: l.producto.codigo })}
                      aria-invalid={l.cantidadNum == null || l.sinStock}
                      // Enter en la cantidad vuelve al buscador, para seguir con el próximo producto.
                      onKeyDown={(e) => e.key === "Enter" && buscador.current?.focus()}
                    />{" "}
                    {t("caja.unidad")}
                    {l.producto.stock !== undefined && <span className="equivalente">{t("caja.enStock", { n: l.producto.stock })}</span>}
                  </td>
                  <td className="num">{formatCentavos(l.producto.precioCentavos)}</td>
                  <td className="num">{l.subtotal == null ? "—" : formatCentavos(l.subtotal)}</td>
                  <td className="acciones">
                    <button
                      type="button"
                      className="secundario"
                      onClick={() => setLineas((ls) => ls.filter((x) => x.producto.id !== l.producto.id))}
                      aria-label={t("caja.quitarDe", { codigo: l.producto.codigo })}
                    >
                      {t("caja.quitar")}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td colSpan={3} className="num">
                  <strong>{t("comun.total")}</strong>
                </td>
                <td className="num total-caja">{formatCentavos(total)}</td>
                <td />
              </tr>
            </tfoot>
          </table>
        )}
      </div>

      {lineas.length > 0 && (
        <div className="card">
          <h2>{t("caja.pago")}</h2>
          <div className="form-linea pago">
            <label className="check">
              <input type="radio" name="medio-pago" checked={medioPago === "E"} onChange={() => setMedioPago("E")} />
              {t("comun.efectivo")}
            </label>
            <label className="check">
              <input type="radio" name="medio-pago" checked={medioPago === "T"} onChange={() => setMedioPago("T")} />
              {t("comun.transferencia")}
            </label>
          </div>
          <div className="form-linea">
            <span className="detalle">{t("caja.cliente")}</span>
            {(
              [
                ["", t("caja.sinDato")],
                ["turista", t("caja.turista")],
                ["residente", t("caja.residente")],
              ] as const
            ).map(([valor, texto]) => (
              <label className="check" key={valor}>
                <input type="radio" name="tipo-cliente" checked={tipoCliente === valor} onChange={() => setTipoCliente(valor)} />
                {texto}
              </label>
            ))}
          </div>
          <div className="form-linea">
            <input
              className="ancho"
              value={observaciones}
              onChange={(e) => setObservaciones(e.target.value)}
              maxLength={300}
              placeholder={medioPago === "T" ? t("caja.nroOperacion") : t("caja.obsOpcional")}
              aria-label={medioPago === "T" ? t("caja.nroOperacionCorto") : t("comun.observaciones")}
            />
          </div>
        </div>
      )}
      <MensajeError error={vender.error} />

      {/* Fijo abajo y siempre visible: el aviso a la izquierda, Cancelar y
          Cobrar a la derecha (Cobrar al final, donde va el pulgar). */}
      <div className="pie-caja no-imprimir">
        <div className="acciones-pie">
          <span className="aviso-pie" role="status">
            {problemas[0] && <span className={lineas.length > 0 ? "alerta-roja" : "detalle"}>{problemas[0]}</span>}
          </span>
          <button type="button" className="secundario" onClick={limpiar} disabled={lineas.length === 0 || vender.isPending}>
            {t("comun.cancelar")}
          </button>
          <button type="button" className="cobrar" onClick={() => vender.mutate()} disabled={problemas.length > 0 || vender.isPending}>
            {vender.isPending ? t("caja.cobrando") : t("caja.cobrar", { total: formatCentavos(total) })}
          </button>
        </div>
      </div>
    </section>
  );
}

// Comunidad (3 letras) + emprendedor (3 dígitos) + producto (6 dígitos): MAP007000123.
const CODIGO = /^[A-Z]{3}\d{9}$/;

// Un solo campo para buscar por código (MAP007000123) o por descripción.
// Muestra hasta 8 sugerencias: flechas para moverse, Enter agrega, Escape limpia.
function BuscadorProducto({
  onElegir,
  onCodigo,
  inputRef,
}: {
  onElegir: (p: Producto) => boolean;
  onCodigo: (codigo: string) => Promise<boolean>;
  inputRef: RefObject<HTMLInputElement | null>;
}) {
  const { t } = useT();
  const [texto, setTexto] = useState("");
  const [marcado, setMarcado] = useState(0);
  const q = useDeferredValue(texto.trim());
  const { data = [], isFetching } = useProductos({ q: q.length >= 2 ? q : undefined, paraCaja: true });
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
          autoFocus
          autoComplete="off"
          role="combobox"
          aria-expanded={abierta}
          aria-controls="sugerencias-caja"
          aria-activedescendant={abierta && lista[indice] ? `sugerencia-${lista[indice].id}` : undefined}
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
              if (CODIGO.test(cod)) void onCodigo(cod).then((ok) => ok && limpiar());
              else elegir(lista[indice]);
            }
          }}
        />
      </label>
      {abierta && (
        <ul className="sugerencias" id="sugerencias-caja" role="listbox">
          {lista.length === 0 && <li className="sin-resultados">{t("caja.sinResultados", { q })}</li>}
          {lista.map((p, i) => (
            <li
              key={p.id}
              id={`sugerencia-${p.id}`}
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
