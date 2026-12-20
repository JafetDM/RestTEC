import type { LineaCarrito, PlatoMenu } from '../menu/menu.models';
import { capacidadSuficiente, periodoActual, periodoFuturo, type Restaurante, type SeleccionMesa } from '../restaurantes/restaurantes.models';

/** Datos del plato al confirmar el pedido, incluido su precio de venta. */
export interface PlatoPedido extends LineaCarrito {
  nombre: string;
  precio: number;
  tiempoPreparacion: number;
  /** Tiempo estimado de INCLUYE en minutos. */
  tiempoEstimado: number;
  /** Confirmación de que el chef terminó el plato. */
  completado: boolean;
}

/** Estados de PEDIDO, compartidos con la vista web de cocina. */
export type EstadoPedido = 'NO_REALIZADO' | 'EN_PREPARACION' | 'LISTO' | 'ENTREGADO';

/** Pedido registrado en memoria durante el Sprint 1. */
export interface PedidoConfirmado {
  idPedido: number;
  cedulaCliente: string;
  fechaHora: string;
  estado: EstadoPedido;
  restaurante: string;
  seleccion: SeleccionMesa;
  platos: PlatoPedido[];
  observaciones: string;
}

/** Nombre del estado que verá el cliente. */
export function etiquetaEstado(estado: EstadoPedido): string {
  const etiquetas: Record<EstadoPedido, string> = {
    NO_REALIZADO: 'Pendiente de preparación',
    EN_PREPARACION: 'En preparación',
    LISTO: 'Listo',
    ENTREGADO: 'Entregado',
  };
  return etiquetas[estado] ?? etiquetas.NO_REALIZADO;
}

/** Un pedido permanece activo hasta que se entrega. */
export function esPedidoActivo(pedido: PedidoConfirmado): boolean {
  return pedido.estado !== 'ENTREGADO';
}

/** Importe calculado con los precios guardados al confirmar. */
export function totalPedido(pedido: PedidoConfirmado): number {
  return pedido.platos.reduce((suma, plato) => suma + plato.precio * plato.cantidad, 0);
}

/** Valida la selección vigente y todas las líneas antes de generar el pedido. */
export function validarPedido(restaurante: Restaurante, seleccion: SeleccionMesa, menu: PlatoMenu[], carrito: LineaCarrito[], ahora: number): string | null {
  const mesa = restaurante.mesas.find(item => item.numeroMesa === seleccion.numeroMesa);
  if (restaurante.idRestaurante !== seleccion.idRestaurante || !mesa || !capacidadSuficiente(mesa, seleccion.comensales)) {
    return 'Revisa la mesa y la cantidad de comensales.';
  }
  const periodo = seleccion.modalidad === 'AHORA'
    ? periodoActual(mesa, ahora)
    : periodoFuturo(mesa, seleccion.periodo, ahora);
  if (!periodo || periodo.desde !== seleccion.periodo.desde || periodo.hasta !== seleccion.periodo.hasta) {
    return 'La mesa ya no está disponible para ese horario. Regresa a las mesas y elige otro periodo.';
  }
  if (carrito.length === 0) return 'Agrega al menos un plato al carrito.';
  if (carrito.some(linea => !Number.isInteger(linea.cantidad) || linea.cantidad < 1 || !menu.some(plato => plato.idPlato === linea.idPlato))
    || new Set(carrito.map(linea => linea.idPlato)).size !== carrito.length) {
    return 'Revisa los platos y cantidades de tu carrito.';
  }
  return null;
}

/** Genera el pedido con una copia de los datos revisados, una vez validados. */
export function crearPedido(idPedido: number, cedulaCliente: string, restaurante: Restaurante, seleccion: SeleccionMesa,
  menu: PlatoMenu[], carrito: LineaCarrito[], ahora: number, observaciones = ''): PedidoConfirmado {
  return {
    idPedido, cedulaCliente, restaurante: restaurante.nombre,
    fechaHora: seleccion.modalidad === 'RESERVA' ? seleccion.periodo.desde : new Date(ahora).toISOString(),
    estado: 'NO_REALIZADO',
    observaciones: observaciones.trim(),
    seleccion: { ...seleccion, periodo: { ...seleccion.periodo } },
    platos: carrito.map(linea => {
      const plato = menu.find(item => item.idPlato === linea.idPlato)!;
      return {
        ...linea, nombre: plato.nombre, precio: plato.precio,
        tiempoPreparacion: plato.tiempoPreparacion, tiempoEstimado: plato.tiempoPreparacion, completado: false,
      };
    }),
  };
}

/** Retira de la disponibilidad los periodos comprometidos por pedidos locales. */
export function aplicarPedidos(restaurantes: Restaurante[], pedidos: PedidoConfirmado[]): Restaurante[] {
  return restaurantes.map(restaurante => ({
    ...restaurante,
    mesas: restaurante.mesas.map(mesa => ({
      ...mesa,
      periodosDisponibles: mesa.periodosDisponibles.filter(periodo => !pedidos.some(({ seleccion, estado }) =>
        estado !== 'ENTREGADO'
        && seleccion.idRestaurante === restaurante.idRestaurante
        && seleccion.numeroMesa === mesa.numeroMesa
        && Date.parse(periodo.desde) < Date.parse(seleccion.periodo.hasta)
        && Date.parse(seleccion.periodo.desde) < Date.parse(periodo.hasta))),
    })),
  }));
}
