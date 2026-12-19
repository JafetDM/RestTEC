import { EstadoPedido, PedidoActivo } from './pedidos.models';

/** Texto de cada estado para mostrar en pantalla. */
export const NOMBRE_ESTADO: Readonly<Record<EstadoPedido, string>> = {
  NO_REALIZADO: 'Pendiente',
  EN_PREPARACION: 'En preparación',
  LISTO: 'Listo',
  ENTREGADO: 'Entregado',
};

const formato = new Intl.NumberFormat('es-CR', {
  style: 'currency',
  currency: 'CRC',
  maximumFractionDigits: 0,
});

/** Da formato de colones a un monto, por ejemplo ₡12 500. */
export function formatoColones(monto: number): string {
  return formato.format(monto);
}

/** Lo mínimo que necesita un pedido para ordenarse por antigüedad (lo usan la vista del restaurante y la de cocina). */
interface PedidoConFecha {
  idPedido: number;
  fechaHora: string;
}

/** Fecha del pedido en milisegundos; las fechas inválidas van al final en vez de romper el orden. */
function marcaDeTiempo(pedido: PedidoConFecha): number {
  const ms = Date.parse(pedido.fechaHora);
  return Number.isNaN(ms) ? Number.POSITIVE_INFINITY : ms;
}

/**
 * Ordena los pedidos del primero al último solicitado (requisito de la vista).
 * Si dos pedidos tienen la misma hora, va primero el de menor número. No modifica el arreglo original.
 */
export function ordenarPorAntiguedad<T extends PedidoConFecha>(pedidos: readonly T[]): T[] {
  return [...pedidos].sort(
    (a, b) => marcaDeTiempo(a) - marcaDeTiempo(b) || a.idPedido - b.idPedido,
  );
}

/** Monto total del pedido = Σ (cantidad × precio) de sus platos. */
export function totalPedido(pedido: PedidoActivo): number {
  return pedido.platos.reduce((suma, plato) => suma + plato.cantidad * plato.precio, 0);
}

/** Monto que falta por facturar = Σ ((cantidad − cantidad facturada) × precio). */
export function pendientePorFacturar(pedido: PedidoActivo): number {
  return pedido.platos.reduce(
    (suma, plato) => suma + Math.max(0, plato.cantidad - plato.cantidadFacturada) * plato.precio,
    0,
  );
}

/** Hora local del pedido en formato 24 h, por ejemplo "13:05" (vacío si la fecha es inválida). */
export function horaPedido(fechaHora: string): string {
  const fecha = new Date(fechaHora);
  if (Number.isNaN(fecha.getTime())) {
    return '';
  }
  const dosDigitos = (n: number) => String(n).padStart(2, '0');
  return `${dosDigitos(fecha.getHours())}:${dosDigitos(fecha.getMinutes())}`;
}

/** Minutos completos desde que se hizo el pedido (nunca negativo; `null` si la fecha es inválida). */
export function minutosTranscurridos(fechaHora: string, ahora: number): number | null {
  const ms = Date.parse(fechaHora);
  return Number.isNaN(ms) ? null : Math.max(0, Math.floor((ahora - ms) / 60_000));
}

/** Texto corto del tiempo transcurrido, por ejemplo "hace 5 min" o "hace 1 h 20 min". */
export function textoTranscurrido(minutos: number | null): string {
  if (minutos === null) {
    return '';
  }
  if (minutos < 1) {
    return 'hace menos de 1 min';
  }
  if (minutos < 60) {
    return `hace ${minutos} min`;
  }
  const horas = Math.floor(minutos / 60);
  const resto = minutos % 60;
  return resto === 0 ? `hace ${horas} h` : `hace ${horas} h ${resto} min`;
}
