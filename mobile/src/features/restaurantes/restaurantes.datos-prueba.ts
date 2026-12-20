import type { MesaRestaurante, PeriodoDisponibilidad, Restaurante } from './restaurantes.models';

/** Horarios ficticios de dos horas, durante los próximos siete días en Costa Rica. */
function crearHorariosReserva(ahora: number): PeriodoDisponibilidad[] {
  const hoy = new Date(ahora - 6 * 60 * 60_000);
  const horarios: PeriodoDisponibilidad[] = [];
  for (let dia = 0; dia < 7; dia += 1) {
    for (const hora of [12, 14, 18, 20]) {
      const inicio = Date.UTC(hoy.getUTCFullYear(), hoy.getUTCMonth(), hoy.getUTCDate() + dia, hora + 6);
      if (inicio > ahora) horarios.push({ desde: new Date(inicio).toISOString(), hasta: new Date(inicio + 120 * 60_000).toISOString() });
    }
  }
  return horarios;
}

function crearMesas(capacidades: readonly number[], ocupadas: readonly number[], horarios: readonly PeriodoDisponibilidad[], ahora: number): MesaRestaurante[] {
  return capacidades.map((capacidad, indice) => {
    const numeroMesa = indice + 1;
    const ocupado = ocupadas.includes(numeroMesa);
    const periodoAhora = {
      desde: new Date(ahora - 15 * 60_000).toISOString(),
      hasta: new Date(ahora + (90 + (indice % 3) * 30) * 60_000).toISOString(),
    };
    const futuros = horarios.filter((horario, posicion) => (indice + posicion) % 3 !== 0
      && (ocupado || Date.parse(horario.desde) >= Date.parse(periodoAhora.hasta)));
    return { numeroMesa, capacidad, ocupado, periodosDisponibles: ocupado ? futuros : [periodoAhora, ...futuros] };
  });
}

/** Datos ficticios para AB#97. Cartago Centro conserva las mesas ocupadas de US07. */
export function crearRestaurantesPrueba(ahora: number): Restaurante[] {
  const horariosReserva = crearHorariosReserva(ahora);
  const cartago = crearMesas([2, 2, 2, 4, 4, 2, 4, 6, 6, 4, 6, 8], [1, 2, 3, 4, 5, 7, 8, 9], horariosReserva, ahora);
  const sanJose = crearMesas([2, 4, 4, 6, 2, 6], [2, 5], horariosReserva, ahora);
  const heredia = crearMesas([2, 4, 6], [1, 2, 3], horariosReserva, ahora);
  return [
    { idRestaurante: 1, nombre: 'RestTEC Cartago Centro', ubicacion: 'Cartago, Cartago, Oriental', telefono: '2551-0000', capacidad: cartago.reduce((total, mesa) => total + mesa.capacidad, 0), mesas: cartago, horariosReserva },
    { idRestaurante: 2, nombre: 'RestTEC San José Centro', ubicacion: 'San José, San José, Carmen', telefono: '2222-0000', capacidad: sanJose.reduce((total, mesa) => total + mesa.capacidad, 0), mesas: sanJose, horariosReserva },
    { idRestaurante: 3, nombre: 'RestTEC Heredia Centro', ubicacion: 'Heredia, Heredia, Heredia', telefono: '2262-0000', capacidad: heredia.reduce((total, mesa) => total + mesa.capacidad, 0), mesas: heredia, horariosReserva },
  ];
}
