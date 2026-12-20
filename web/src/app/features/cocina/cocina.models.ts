import { EstadoPedido } from '../restaurante/pedidos/pedidos.models';

/**
 * Modelos de la Vista Chef (US08).
 * Reflejan lo que la API C# .NET devolverá en el Sprint 2 (mismos nombres y campos).
 * Los estados del pedido son los mismos de la vista del restaurante (D-37).
 */

/** Chef que tiene asignado un pedido (relación PREPARA). */
export interface ChefPedido {
  idEmpleado: number;
  nombre: string;
}

/** Plato de un pedido tal como lo ve la cocina (relación INCLUYE). */
export interface PlatoCocina {
  idPlato: number;
  nombre: string;
  cantidad: number;
  /** Tiempo estimado de preparación en minutos (INCLUYE.Tiempo_estimado). */
  tiempoEstimado: number;
  /** El chef confirmó que el plato está listo (INCLUYE.Completado). */
  completado: boolean;
}

/** Pedido activo del restaurante del chef (todavía no se ha entregado). */
export interface PedidoCocina {
  idPedido: number;
  /** Fecha y hora en que se generó el pedido (ISO 8601). */
  fechaHora: string;
  numeroMesa: number;
  comensales: number;
  /** `null` mientras ningún chef lo haya tomado. */
  chef: ChefPedido | null;
  estado: EstadoPedido;
  platos: PlatoCocina[];
}

/** Tipo de grupo en la vista: los sin asignar, los del chef que inició sesión o los de otro chef. */
export type TipoGrupo = 'SIN_ASIGNAR' | 'MIOS' | 'OTRO_CHEF';

/** Un bloque de la vista: pedidos sin asignar, los míos o los de otro chef. */
export interface GrupoPedidos {
  tipo: TipoGrupo;
  titulo: string;
  /** Chef del grupo; `null` en el grupo de pedidos sin asignar. */
  chef: ChefPedido | null;
  /** Pedidos del grupo, del primero al último solicitado. */
  pedidos: PedidoCocina[];
}
