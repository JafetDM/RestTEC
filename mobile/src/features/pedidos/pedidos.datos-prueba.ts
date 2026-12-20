import { menuRestaurante } from '../menu/menu.datos-prueba';
import type { LineaCarrito } from '../menu/menu.models';
import { crearRestaurantesPrueba } from '../restaurantes/restaurantes.datos-prueba';
import type { SeleccionMesa } from '../restaurantes/restaurantes.models';
import { crearPedido, type EstadoPedido, type PedidoConfirmado } from './pedidos.models';

/** Pedidos ficticios exclusivos de la cuenta de demostración para recorrer los estados de US11. */
export function crearPedidosPrueba(ahora: number, cedulaCliente: string): PedidoConfirmado[] {
  const restaurantes = crearRestaurantesPrueba(ahora);
  const cartago = restaurantes[0];
  const sanJose = restaurantes[1];
  const heredia = restaurantes[2];

  function pedido(id: number, restaurante: typeof cartago, seleccion: SeleccionMesa, fecha: number,
    estado: EstadoPedido, carrito: LineaCarrito[], observaciones = '', completados: number[] = []): PedidoConfirmado {
    const nuevo = crearPedido(id, cedulaCliente, restaurante, seleccion, menuRestaurante(restaurante.idRestaurante), carrito, fecha, observaciones);
    return {
      ...nuevo,
      estado,
      platos: nuevo.platos.map(plato => ({
        ...plato,
        completado: estado === 'LISTO' || estado === 'ENTREGADO' || completados.includes(plato.idPlato),
      })),
    };
  }

  function mesa(idRestaurante: number, numeroMesa: number, comensales: number, inicio: number, fin: number): SeleccionMesa {
    return {
      idRestaurante, numeroMesa, comensales, modalidad: 'AHORA',
      periodo: { desde: new Date(inicio).toISOString(), hasta: new Date(fin).toISOString() },
    };
  }

  // La mesa 10 de Cartago ofrece al menos un periodo futuro de prueba.
  const periodoReserva = cartago.mesas.find(item => item.numeroMesa === 10)!.periodosDisponibles
    .find(periodo => Date.parse(periodo.desde) > ahora)!;
  const reserva: SeleccionMesa = {
    idRestaurante: cartago.idRestaurante, numeroMesa: 10, comensales: 4, modalidad: 'RESERVA', periodo: periodoReserva,
  };
  const minutos = 60_000;
  return [
    pedido(1901, cartago, reserva, ahora, 'NO_REALIZADO', [{ idPlato: 4, cantidad: 4 }, { idPlato: 12, cantidad: 4 }]),
    pedido(1902, sanJose, mesa(2, 2, 3, ahora - 12 * minutos, ahora + 90 * minutos), ahora - 12 * minutos,
      'EN_PREPARACION', [{ idPlato: 1, cantidad: 2 }, { idPlato: 5, cantidad: 1 }, { idPlato: 12, cantidad: 3 }, { idPlato: 11, cantidad: 1 }], 'Un arroz con pollo sin maíz.', [12]),
    pedido(1903, heredia, mesa(3, 2, 2, ahora - 30 * minutos, ahora + 60 * minutos), ahora - 30 * minutos,
      'LISTO', [{ idPlato: 3, cantidad: 2 }, { idPlato: 11, cantidad: 2 }]),
    pedido(1904, cartago, mesa(1, 6, 2, ahora - 24 * 60 * minutos, ahora - 22 * 60 * minutos), ahora - 24 * 60 * minutos,
      'ENTREGADO', [{ idPlato: 1, cantidad: 2 }, { idPlato: 15, cantidad: 2 }]),
  ];
}
