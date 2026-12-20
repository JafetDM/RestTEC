import { ordenarPorAntiguedad } from '../restaurante/pedidos/pedidos.utils';
import { ChefPedido, GrupoPedidos, PedidoCocina, PlatoCocina } from './cocina.models';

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

/** Control de tiempo de un plato (AB#89), calculado en un momento dado. */
export interface TiempoPlato {
  /** Hora estimada de fin (ISO 8601) = PEDIDO.Fecha_hora + INCLUYE.Tiempo_estimado. */
  horaFin: string;
  /** Minutos que faltan para la hora estimada de fin; 0 o negativo si ya se cumplió. */
  minutosRestantes: number;
  /** Porcentaje del tiempo estimado que ya pasó, entre 0 y 100. */
  porcentaje: number;
  /** El tiempo estimado ya se cumplió y el plato espera que el chef confirme. */
  vencido: boolean;
}

/**
 * Tiempo restante de un plato del pedido (D-57).
 * La hora de fin sale de la fórmula del modelo: Hora_estimada_fin = Fecha_hora + Tiempo_estimado.
 * Devuelve `null` si la fecha del pedido no es válida, para que la vista nunca muestre "NaN".
 */
export function tiempoPlato(
  pedido: PedidoCocina,
  plato: PlatoCocina,
  ahora: number,
): TiempoPlato | null {
  const inicio = Date.parse(pedido.fechaHora);
  if (Number.isNaN(inicio)) {
    return null;
  }
  const duracion = Math.max(0, plato.tiempoEstimado) * 60_000;
  const fin = inicio + duracion;
  const transcurrido = Math.max(0, ahora - inicio);
  const porcentaje = duracion === 0 ? 100 : Math.min(100, (transcurrido / duracion) * 100);
  return {
    horaFin: new Date(fin).toISOString(),
    minutosRestantes: Math.ceil((fin - ahora) / 60_000),
    porcentaje: Math.round(porcentaje),
    vencido: ahora >= fin,
  };
}

/** Texto del tiempo restante, por ejemplo "Faltan 8 min" o "Tiempo cumplido hace 3 min". */
export function textoRestante(minutosRestantes: number): string {
  if (minutosRestantes > 1) {
    return `Faltan ${minutosRestantes} min`;
  }
  if (minutosRestantes === 1) {
    return 'Falta 1 min';
  }
  if (minutosRestantes === 0) {
    return 'Tiempo cumplido';
  }
  const pasados = -minutosRestantes;
  return `Tiempo cumplido hace ${pasados} min`;
}
