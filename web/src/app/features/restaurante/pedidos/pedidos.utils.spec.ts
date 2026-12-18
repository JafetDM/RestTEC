import { PedidoActivo } from './pedidos.models';
import {
  formatoColones,
  horaPedido,
  minutosTranscurridos,
  ordenarPorAntiguedad,
  pendientePorFacturar,
  textoTranscurrido,
  totalPedido,
} from './pedidos.utils';

function pedido(
  idPedido: number,
  fechaHora: string,
  platos: PedidoActivo['platos'] = [],
): PedidoActivo {
  return {
    idPedido,
    fechaHora,
    numeroMesa: 1,
    comensales: 1,
    cliente: { cedula: '1-0000-0000', nombre: 'Cliente' },
    chef: null,
    estado: 'NO_REALIZADO',
    platos,
  };
}

describe('pedidos.utils', () => {
  it('ordena del primero al último solicitado sin modificar el arreglo original', () => {
    const original = [
      pedido(3, '2027-01-02T18:30:00Z'),
      pedido(1, '2027-01-02T17:00:00Z'),
      pedido(2, '2027-01-02T18:00:00Z'),
    ];
    expect(ordenarPorAntiguedad(original).map((p) => p.idPedido)).toEqual([1, 2, 3]);
    expect(original.map((p) => p.idPedido)).toEqual([3, 1, 2]);
  });

  it('con la misma hora ordena por número de pedido y deja las fechas inválidas al final', () => {
    const pedidos = [
      pedido(9, 'fecha-mala'),
      pedido(5, '2027-01-02T18:00:00Z'),
      pedido(4, '2027-01-02T18:00:00Z'),
    ];
    expect(ordenarPorAntiguedad(pedidos).map((p) => p.idPedido)).toEqual([4, 5, 9]);
  });

  it('calcula el total y lo pendiente por facturar', () => {
    const p = pedido(1, '2027-01-02T18:00:00Z', [
      {
        idPlato: 1,
        nombre: 'Casado',
        cantidad: 2,
        precio: 4500,
        cantidadFacturada: 1,
        completado: true,
      },
      {
        idPlato: 2,
        nombre: 'Café',
        cantidad: 3,
        precio: 1000,
        cantidadFacturada: 0,
        completado: true,
      },
    ]);
    expect(totalPedido(p)).toBe(12000);
    expect(pendientePorFacturar(p)).toBe(7500);
  });

  it('da formato de colones sin decimales', () => {
    expect(formatoColones(12500)).toMatch(/^₡\s?12\s?500$/);
  });

  it('muestra la hora local en formato 24 h', () => {
    expect(horaPedido(new Date(2027, 0, 2, 9, 5).toISOString())).toBe('09:05');
    expect(horaPedido(new Date(2027, 0, 2, 18, 40).toISOString())).toBe('18:40');
    expect(horaPedido('fecha-mala')).toBe('');
  });

  it('calcula los minutos transcurridos y su texto', () => {
    const ahora = Date.parse('2027-01-02T18:00:00Z');
    expect(minutosTranscurridos('2027-01-02T17:35:30Z', ahora)).toBe(24);
    expect(minutosTranscurridos('2027-01-02T18:05:00Z', ahora)).toBe(0);
    expect(minutosTranscurridos('fecha-mala', ahora)).toBeNull();
    expect(textoTranscurrido(0)).toBe('hace menos de 1 min');
    expect(textoTranscurrido(24)).toBe('hace 24 min');
    expect(textoTranscurrido(60)).toBe('hace 1 h');
    expect(textoTranscurrido(95)).toBe('hace 1 h 35 min');
    expect(textoTranscurrido(null)).toBe('');
  });
});
