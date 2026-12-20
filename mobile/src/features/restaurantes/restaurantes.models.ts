/** Intervalo de disponibilidad que el servicio entrega para una mesa. */
export interface PeriodoDisponibilidad {
  desde: string;
  hasta: string;
}

export interface MesaRestaurante {
  numeroMesa: number;
  capacidad: number;
  ocupado: boolean;
  periodosDisponibles: readonly PeriodoDisponibilidad[];
}

export interface Restaurante {
  idRestaurante: number;
  nombre: string;
  ubicacion: string;
  capacidad: number;
  telefono: string;
  mesas: readonly MesaRestaurante[];
  horariosReserva: readonly PeriodoDisponibilidad[];
}

export type ModalidadMesa = 'AHORA' | 'RESERVA';

/** Selección que se conservará al construir el pedido en las siguientes vistas. */
export interface SeleccionMesa {
  idRestaurante: number;
  numeroMesa: number;
  comensales: number;
  modalidad: ModalidadMesa;
  periodo: PeriodoDisponibilidad;
}

/** Devuelve el periodo disponible actualmente si la mesa está libre. */
export function periodoActual(mesa: MesaRestaurante, ahora: number): PeriodoDisponibilidad | undefined {
  if (mesa.ocupado) return undefined;
  return mesa.periodosDisponibles.find(periodo => Date.parse(periodo.desde) <= ahora && ahora < Date.parse(periodo.hasta));
}

/** Devuelve el intervalo futuro si la mesa tiene disponibilidad para ese horario. */
export function periodoFuturo(mesa: MesaRestaurante, horario: PeriodoDisponibilidad | undefined, ahora: number): PeriodoDisponibilidad | undefined {
  if (!horario || Date.parse(horario.desde) <= ahora) return undefined;
  return mesa.periodosDisponibles.find(periodo => periodo.desde === horario.desde && periodo.hasta === horario.hasta);
}

/** Verifica que la mesa pueda alojar a todos los comensales. */
export function capacidadSuficiente(mesa: MesaRestaurante, comensales: number): boolean {
  return Number.isInteger(comensales) && comensales > 0 && comensales <= mesa.capacidad;
}

export function contarMesasDisponibles(restaurante: Restaurante, ahora: number): number {
  return restaurante.mesas.filter(mesa => periodoActual(mesa, ahora)).length;
}

const formatoDia = new Intl.DateTimeFormat('es-CR', { timeZone: 'America/Costa_Rica', weekday: 'short', day: 'numeric', month: 'short' });
const formatoHora = new Intl.DateTimeFormat('es-CR', { timeZone: 'America/Costa_Rica', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

export function diaPeriodo(periodo: PeriodoDisponibilidad): string {
  return formatoDia.format(new Date(periodo.desde));
}

export function horasPeriodo(periodo: PeriodoDisponibilidad): string {
  return `${formatoHora.format(new Date(periodo.desde))} – ${formatoHora.format(new Date(periodo.hasta))}`;
}

/** Representa el intervalo en hora de Costa Rica, incluyendo la fecha cuando cruza de día. */
export function formatoPeriodo(periodo: PeriodoDisponibilidad): string {
  const diaDesde = diaPeriodo(periodo);
  const diaHasta = formatoDia.format(new Date(periodo.hasta));
  return diaDesde === diaHasta
    ? `${diaDesde} · ${horasPeriodo(periodo)}`
    : `${diaDesde}, ${formatoHora.format(new Date(periodo.desde))} – ${diaHasta}, ${formatoHora.format(new Date(periodo.hasta))}`;
}
