import { ordenarPorAntiguedad } from '../restaurante/pedidos/pedidos.utils';
import { ChefPedido, GrupoPedidos, PedidoCocina } from './cocina.models';

/** Un pedido sigue activo para la cocina mientras no se haya entregado. */
export function esActivoEnCocina(pedido: PedidoCocina): boolean {
  return pedido.estado !== 'ENTREGADO';
}

/**
 * Agrupa los pedidos activos como pide el enunciado: los que no tienen chef y los de cada chef.
 * Orden de los grupos:
 * 1. "Sin asignar", siempre, aunque esté vacío (de ahí se toman los pedidos).
 * 2. "Mis pedidos", siempre, con los del chef que inició sesión.
 * 3. Un grupo por cada otro chef que tenga pedidos, por nombre.
 * Dentro de cada grupo, los pedidos van del primero al último solicitado.
 */
export function agruparPorChef(
  pedidos: readonly PedidoCocina[],
  idChefActual: number | null,
): GrupoPedidos[] {
  const activos = ordenarPorAntiguedad(pedidos.filter(esActivoEnCocina));

  const sinAsignar = activos.filter((p) => p.chef === null);
  const mios = activos.filter((p) => p.chef !== null && p.chef.idEmpleado === idChefActual);

  const otros = new Map<number, { chef: ChefPedido; pedidos: PedidoCocina[] }>();
  for (const pedido of activos) {
    if (pedido.chef === null || pedido.chef.idEmpleado === idChefActual) {
      continue;
    }
    const grupo = otros.get(pedido.chef.idEmpleado);
    if (grupo) {
      grupo.pedidos.push(pedido);
    } else {
      otros.set(pedido.chef.idEmpleado, { chef: pedido.chef, pedidos: [pedido] });
    }
  }

  const gruposOtros: GrupoPedidos[] = [...otros.values()]
    .sort((a, b) => a.chef.nombre.localeCompare(b.chef.nombre, 'es'))
    .map(({ chef, pedidos: lista }) => ({
      tipo: 'OTRO_CHEF',
      titulo: chef.nombre,
      chef,
      pedidos: lista,
    }));

  return [
    { tipo: 'SIN_ASIGNAR', titulo: 'Sin asignar', chef: null, pedidos: sinAsignar },
    {
      tipo: 'MIOS',
      titulo: 'Mis pedidos',
      chef: mios[0]?.chef ?? null,
      pedidos: mios,
    },
    ...gruposOtros,
  ];
}

/** Cantidad total de unidades del pedido, por ejemplo 3 casados y 2 cafés = 5. */
export function unidadesPedido(pedido: PedidoCocina): number {
  return pedido.platos.reduce((suma, plato) => suma + plato.cantidad, 0);
}
