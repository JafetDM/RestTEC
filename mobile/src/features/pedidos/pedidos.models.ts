import type { LineaCarrito, PlatoMenu } from '../menu/menu.models';
import { capacidadSuficiente, periodoActual, periodoFuturo, type Restaurante, type SeleccionMesa } from '../restaurantes/restaurantes.models';

/** Datos del plato al confirmar el pedido, incluido su precio de venta. */
export interface PlatoPedido extends LineaCarrito {
  nombre: string;
  precio: number;
  tiempoPreparacion: number;
}

/** Pedido local de prueba, pendiente de asignación a un chef. */
export interface PedidoConfirmado {
  idPedido: number;
  cedulaCliente: string;
  fechaHora: string;
  estado: 'PENDIENTE';
  restaurante: string;
  seleccion: SeleccionMesa;
  platos: PlatoPedido[];
  observaciones: string;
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
    estado: 'PENDIENTE',
    observaciones: observaciones.trim(),
    seleccion: { ...seleccion, periodo: { ...seleccion.periodo } },
    platos: carrito.map(linea => {
      const plato = menu.find(item => item.idPlato === linea.idPlato)!;
      return { ...linea, nombre: plato.nombre, precio: plato.precio, tiempoPreparacion: plato.tiempoPreparacion };
    }),
  };
}

/** Retira de la disponibilidad los periodos comprometidos por pedidos locales. */
export function aplicarPedidos(restaurantes: Restaurante[], pedidos: PedidoConfirmado[]): Restaurante[] {
  return restaurantes.map(restaurante => ({
    ...restaurante,
    mesas: restaurante.mesas.map(mesa => ({
      ...mesa,
      periodosDisponibles: mesa.periodosDisponibles.filter(periodo => !pedidos.some(({ seleccion }) =>
        seleccion.idRestaurante === restaurante.idRestaurante
        && seleccion.numeroMesa === mesa.numeroMesa
        && Date.parse(periodo.desde) < Date.parse(seleccion.periodo.hasta)
        && Date.parse(seleccion.periodo.desde) < Date.parse(periodo.hasta))),
    })),
  }));
}
