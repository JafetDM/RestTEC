import type { PedidoConfirmado, PlatoPedido } from './pedidos.models';

export type EstadoAvance = 'PROGRAMADO' | 'PENDIENTE' | 'EN_PREPARACION' | 'ESPERANDO_CONFIRMACION' | 'LISTO' | 'SIN_ESTIMACION';

export interface AvancePlato {
  porcentaje: number;
  minutosRestantes: number | null;
  estado: EstadoAvance;
}

/** Avance estimado desde la fecha del pedido. El chef debe confirmar que el plato está listo. */
export function calcularAvancePlato(pedido: PedidoConfirmado, plato: PlatoPedido, ahora: number): AvancePlato {
  if (plato.completado || pedido.estado === 'LISTO' || pedido.estado === 'ENTREGADO') {
    return { porcentaje: 100, minutosRestantes: 0, estado: 'LISTO' };
  }

  const inicio = Date.parse(pedido.fechaHora);
  const minutos = plato.tiempoEstimado ?? plato.tiempoPreparacion;
  if (!Number.isFinite(inicio) || !Number.isFinite(ahora) || !Number.isFinite(minutos) || minutos < 0) {
    return { porcentaje: 0, minutosRestantes: null, estado: 'SIN_ESTIMACION' };
  }
  if (ahora < inicio) {
    return { porcentaje: 0, minutosRestantes: minutos, estado: 'PROGRAMADO' };
  }

  const duracion = minutos * 60_000;
  const transcurrido = Math.max(0, ahora - inicio);
  if (transcurrido >= duracion) {
    return { porcentaje: 100, minutosRestantes: 0, estado: 'ESPERANDO_CONFIRMACION' };
  }

  return {
    porcentaje: Math.min(99, Math.round(transcurrido / duracion * 100)),
    minutosRestantes: Math.ceil((duracion - transcurrido) / 60_000),
    estado: pedido.estado === 'NO_REALIZADO' ? 'PENDIENTE' : 'EN_PREPARACION',
  };
}

export function textoAvance(avance: AvancePlato): string {
  switch (avance.estado) {
    case 'LISTO': return 'Listo · confirmado por el chef';
    case 'PROGRAMADO': return 'Preparación prevista para el horario reservado';
    case 'ESPERANDO_CONFIRMACION': return 'Tiempo estimado cumplido · esperando confirmación del chef';
    case 'SIN_ESTIMACION': return 'Tiempo estimado no disponible';
    case 'PENDIENTE': return 'Pendiente de preparación';
    case 'EN_PREPARACION': return avance.minutosRestantes === 1 ? 'Falta aproximadamente 1 min' : 'Faltan aproximadamente ' + avance.minutosRestantes + ' min';
  }
}
