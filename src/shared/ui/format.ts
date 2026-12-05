// La API maneja plata en centavos (enteros). Acá se pasa a pesos para mostrar.
const pesos = new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS" });

export const formatCentavos = (centavos: number) => pesos.format(centavos / 100);

// Lo que se escribe en un campo de precio ("18.900", "18900,50", "$ 1.890") a
// centavos. Devuelve null si no es un número.
export function pesosACentavos(texto: string): number | null {
  let t = texto.replace(/\$|\s/g, "");
  if (t === "") return null;
  if (t.includes(",") && t.includes(".")) t = t.replace(/\./g, "").replace(",", ".");
  else if (t.includes(",")) t = t.replace(",", ".");
  else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, "");
  if (!/^\d+(\.\d+)?$/.test(t)) return null;
  return Math.round(Number(t) * 100);
}

// Para cargar un precio en un input: 1890050 → "18900,50".
export const centavosAInput = (centavos: number | null) =>
  centavos == null ? "" : (centavos / 100).toFixed(2).replace(".", ",").replace(/,00$/, "");
