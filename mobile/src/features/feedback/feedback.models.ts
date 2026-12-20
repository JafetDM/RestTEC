import type { PedidoConfirmado } from '../pedidos/pedidos.models';

/** Datos que el cliente completa al calificar uno o varios platos entregados. */
export interface DatosFeedback {
  idsPlato: number[];
  calificacion: number;
  comentario: string;
}

/** Registro local de FEEDBACK relacionado con los platos seleccionados (RECIBE). */
export interface Feedback extends DatosFeedback {
  idFeedback: number;
  idPedido: number;
  cedulaCliente: string;
  fechaHora: string;
}

/** Calificaciones correspondientes al pedido y a su cliente. */
export function feedbackDelPedido(feedbacks: readonly Feedback[], pedido: PedidoConfirmado): Feedback[] {
  return feedbacks.filter(feedback => feedback.idPedido === pedido.idPedido && feedback.cedulaCliente === pedido.cedulaCliente);
}

/** Los platos de un pedido se pueden calificar una vez cada uno. */
export function platosSinCalificar(pedido: PedidoConfirmado, feedbacks: readonly Feedback[]) {
  const calificados = new Set(feedbackDelPedido(feedbacks, pedido).flatMap(feedback => feedback.idsPlato));
  return pedido.platos.filter(plato => !calificados.has(plato.idPlato));
}

/** Valida que la calificación corresponda al cliente y a platos entregados y pendientes de calificar. */
export function validarFeedback(pedido: PedidoConfirmado, cedulaCliente: string, datos: DatosFeedback, feedbacks: readonly Feedback[]): string | null {
  if (pedido.cedulaCliente !== cedulaCliente || pedido.estado !== 'ENTREGADO') {
    return 'Solo puedes calificar tus pedidos entregados.';
  }
  const disponibles = platosSinCalificar(pedido, feedbacks);
  if (datos.idsPlato.length === 0) return 'Selecciona al menos un plato.';
  if (new Set(datos.idsPlato).size !== datos.idsPlato.length
    || datos.idsPlato.some(id => !disponibles.some(plato => plato.idPlato === id))) {
    return 'Selecciona únicamente platos que aún puedas calificar.';
  }
  if (!Number.isInteger(datos.calificacion) || datos.calificacion < 1 || datos.calificacion > 5) {
    return 'Selecciona una calificación de 1 a 5 estrellas.';
  }
  if (!datos.comentario.trim()) return 'Escribe un comentario sobre los platos seleccionados.';
  return null;
}

/** Construye el registro local después de validar la calificación. */
export function crearFeedback(idFeedback: number, pedido: PedidoConfirmado, datos: DatosFeedback, ahora: number): Feedback {
  return {
    idFeedback,
    idPedido: pedido.idPedido,
    cedulaCliente: pedido.cedulaCliente,
    fechaHora: new Date(ahora).toISOString(),
    idsPlato: [...datos.idsPlato],
    calificacion: datos.calificacion,
    comentario: datos.comentario.trim(),
  };
}
