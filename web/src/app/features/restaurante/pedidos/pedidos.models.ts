/**
 * Modelos de pedidos para la Vista Administrador de Restaurante (US07).
 * Reflejan las entidades PEDIDO, INCLUYE, MESA y CLIENTE del modelo conceptual.
 * Cuando exista la API, estos tipos deben coincidir con sus DTOs (mismos nombres y campos).
 */

/** Estados de un pedido (AGENTS.md, sección 4). Se usan sin tildes, igual que los roles (D-08). */
export type EstadoPedido = 'NO_REALIZADO' | 'EN_PREPARACION' | 'LISTO' | 'ENTREGADO';

/** Un plato dentro de un pedido (relación INCLUYE con el precio del menú del restaurante, OFRECE). */
export interface PlatoPedido {
  idPlato: number;
  nombre: string;
  /** Unidades pedidas. */
  cantidad: number;
  /** Precio unitario del plato en el menú del restaurante, en colones. */
  precio: number;
  /** Unidades que ya se incluyeron en alguna factura (facturación parcial, DETALLA). */
  cantidadFacturada: number;
  /** El chef confirmó que el plato está listo. */
  completado: boolean;
}

/** Pedido activo de un restaurante: todavía tiene platos sin facturar. */
export interface PedidoActivo {
  idPedido: number;
  /** Fecha y hora en que se generó el pedido (ISO 8601). */
  fechaHora: string;
  numeroMesa: number;
  comensales: number;
  cliente: { cedula: string; nombre: string };
  /** Nombre del chef que tomó el pedido, o `null` si nadie lo ha tomado. */
  chef: string | null;
  estado: EstadoPedido;
  platos: PlatoPedido[];
}

/** Unidades de un plato que se incluyen en una factura (lo que elige el administrador). */
export interface SeleccionPlato {
  idPlato: number;
  cantidad: number;
}

/** Línea de una factura (relación DETALLA). */
export interface LineaFactura {
  idPlato: number;
  nombre: string;
  cantidad: number;
  /** Precio unitario del plato al momento de facturar, en colones. */
  precio: number;
}

/** Datos del restaurante que aparecen en el encabezado de la factura. */
export interface DatosRestaurante {
  idRestaurante: number;
  nombre: string;
  /** Provincia, cantón y distrito. */
  ubicacion: string;
  telefono: string;
}

/** Factura generada para un pedido. Un pedido puede tener varias (facturación parcial). */
export interface Factura {
  idFactura: number;
  /** Consecutivo propio del restaurante (no es global). */
  consecutivo: number;
  restaurante: DatosRestaurante;
  idPedido: number;
  numeroMesa: number;
  cliente: { cedula: string; nombre: string };
  /** Fecha y hora de emisión (ISO 8601). */
  fechaHora: string;
  lineas: LineaFactura[];
  /** Monto_total = Σ (cantidad × precio) de las líneas. */
  montoTotal: number;
}
