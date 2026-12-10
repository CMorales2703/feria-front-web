// Tipos de lo que devuelve la API. Copiados a mano de los esquemas de Zod de la API
// (se ven completos en /api/docs).
import type { Alcance } from "../../features/auth/api";

export type Ref = { id: number; codigo: string; nombre: string };
export type RefComunidad = { id: number; nomenclatura: string; nombre: string };

export type Comunidad = RefComunidad & {
  descripcion: string | null;
  activo: boolean;
  emprendedores: number;
  loncos?: { id: number; nombre: string }[];
};

export type Emprendimiento = {
  id: number;
  // Nomenclatura de la comunidad + número de 3 dígitos (MAP007).
  codigo: string;
  numero: number;
  comunidad: RefComunidad;
  nombre: string;
  responsable: string | null;
  rubro: string | null;
  alias?: string | null;
  cvu?: string | null;
  mail?: string | null;
  activo: boolean;
  // Sus productos con esta cantidad o menos aparecen como stock bajo.
  stockAviso: number;
};

export type AlertasStock = {
  data: {
    producto: { id: number; codigo: string; descripcion: string };
    emprendimiento: { id: number; codigo: string; nombre: string };
    stock: number;
    aviso: number;
  }[];
  // Aviso del emprendimiento del usuario (null si no es emprendedor).
  avisoPropio: number | null;
};

export type Producto = {
  id: number;
  codigo: string;
  descripcion: string;
  precioCentavos: number;
  artesanal: boolean;
  llevaVencimiento: boolean;
  // "AAAA-MM-DD" (la fecha más próxima), si lleva vencimiento.
  vencimiento: string | null;
  // Lo marca un Lonco o el Pewtun después de controlar el producto.
  fiscalizado: boolean;
  fiscalizadoEn: string | null;
  fiscalizadoPor: string | null;
  activo: boolean;
  emprendimiento: Ref;
  comunidad: RefComunidad;
  ingresado?: number;
  vendido?: number;
  stock?: number;
};

export type Ingreso = {
  id: number;
  fecha: string;
  cantidad: number;
  observaciones: string | null;
  producto: { id: number; codigo: string; descripcion: string };
  emprendimiento: Ref;
  cargadoPor: string;
  anulado: boolean;
  motivoAnulacion: string | null;
};

export type LineaVenta = {
  ventaId: number;
  fecha: string;
  turno: "M" | "T";
  medioPago: "E" | "T";
  tipoCliente: "turista" | "residente" | null;
  observaciones: string | null;
  codigo: string;
  descripcion: string;
  emprendimiento: Ref;
  cantidad: number;
  precioUnitarioCentavos: number;
  subtotalCentavos: number;
  vendidoPor: string;
  anulada: boolean;
};

export type Retiro = {
  id: number;
  fecha: string;
  montoCentavos: number;
  recibidoPor: string;
  observaciones: string | null;
  emprendimiento: Ref;
  registradoPor: string;
  anulado: boolean;
  motivoAnulacion: string | null;
};

export type ConfigComision = {
  comisionCajeroPorcentaje: number;
  comisionGeneralPorcentaje: number;
  periodoComision: "semana" | "mes";
};

export type PeriodoComision = {
  desde: string;
  hasta: string;
  ventasCentavos: number;
  fueCajero: boolean;
  porcentaje: number;
  comisionCentavos: number;
};

export type Saldo = {
  emprendimiento: Ref & { rubro: string | null };
  ventasTotalCentavos: number;
  ventasEfectivoCentavos: number;
  ventasTransferenciaCentavos: number;
  comisionCentavos: number;
  periodos: PeriodoComision[];
  retirosCentavos: number;
  saldoCentavos: number;
  unidadesIngresadas: number;
  unidadesVendidas: number;
};

export type Tablero = {
  totalCentavos: number;
  efectivoCentavos: number;
  transferenciaCentavos: number;
  ventas: number;
  unidades: number;
  turistas: number;
  residentes: number;
  porDia: { fecha: string; turno: "M" | "T"; efectivoCentavos: number; transferenciaCentavos: number; ventas: number }[];
  topProductos: { codigo: string; descripcion: string; unidades: number; totalCentavos: number }[];
};

export type UsuarioAdmin = {
  id: number;
  usuario: string;
  nombre: string;
  rolId: number;
  rolClave: string;
  rolNombre: string;
  rolAlcance: Alcance;
  emprendimientoId: number | null;
  comunidadIds: number[];
  activo: boolean;
  debeCambiarPassword: boolean;
  bloqueado: boolean;
  creadoEn: string;
};

export type Rol = {
  id: number;
  clave: string;
  nombre: string;
  descripcion: string | null;
  sistema: boolean;
  alcance: Alcance;
  permisos: string[];
};

export type EventoAuditoria = {
  id: number;
  creadoEn: string;
  usuarioNombre: string | null;
  accion: string;
  entidad: string | null;
  entidadId: string | null;
  antes: Record<string, unknown> | null;
  despues: Record<string, unknown> | null;
  ip: string | null;
};

export type VencimientosStock = {
  data: {
    producto: { id: number; codigo: string; descripcion: string };
    emprendimiento: { id: number; codigo: string; nombre: string };
    vencimiento: string;
    // Días que faltan (negativo = ya vencido).
    dias: number;
    stock: number;
  }[];
  dias: number;
};
