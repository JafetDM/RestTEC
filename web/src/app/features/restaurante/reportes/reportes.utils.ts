import {
  ClienteMasOrdenes,
  MetadatoReporte,
  PlatoMasGanancia,
  PlatoMasVendido,
  PlatoMejorFeedback,
  TipoReporte,
} from './reportes.models';

/** Cantidad máxima de registros por reporte (Top 10 del enunciado). */
export const LIMITE_TOP = 10;

/** Catálogo de los cuatro reportes gerenciales en el orden del enunciado. */
export const METADATOS_REPORTES: readonly MetadatoReporte[] = [
  {
    tipo: 'PLATOS_MAS_VENDIDOS',
    titulo: 'Top 10 platos más vendidos',
    tituloCorto: 'Más vendidos',
    descripcion: 'Platos con mayor cantidad de unidades vendidas en el restaurante.',
    nombreArchivo: 'top-10-platos-mas-vendidos',
  },
  {
    tipo: 'PLATOS_MAS_GANANCIA',
    titulo: 'Top 10 platos con más ganancias',
    tituloCorto: 'Más ganancias',
    descripcion: 'Platos ordenados por ganancia total acumulada (precio − costo).',
    nombreArchivo: 'top-10-platos-mas-ganancias',
  },
  {
    tipo: 'PLATOS_MEJOR_FEEDBACK',
    titulo: 'Top 10 platos con mejor feedback',
    tituloCorto: 'Mejor feedback',
    descripcion: 'Platos mejor calificados por los clientes (escala de 1 a 5 estrellas).',
    nombreArchivo: 'top-10-platos-mejor-feedback',
  },
  {
    tipo: 'CLIENTES_MAS_ORDENES',
    titulo: 'Top 10 clientes con más órdenes',
    tituloCorto: 'Clientes frecuentes',
    descripcion: 'Clientes que han generado la mayor cantidad de pedidos.',
    nombreArchivo: 'top-10-clientes-mas-ordenes',
  },
];

/** Busca los metadatos de un reporte por su código. */
export function metadatoDeReporte(tipo: TipoReporte): MetadatoReporte {
  return METADATOS_REPORTES.find((m) => m.tipo === tipo) ?? METADATOS_REPORTES[0];
}

const formatoColonesIntl = new Intl.NumberFormat('es-CR', {
  style: 'currency',
  currency: 'CRC',
  maximumFractionDigits: 0,
});

/** Da formato de colones enteros a un monto, por ejemplo ₡42 000. */
export function formatoColones(monto: number): string {
  return formatoColonesIntl.format(monto);
}

/**
 * Formato de colones con caracteres ASCII estándar ("CRC 42,000") para PDF con fuentes
 * Helvetica integradas, que no incluyen el glifo ₡ ni espacios finos de es-CR.
 */
export function formatoColonesPdf(monto: number): string {
  const signo = monto < 0 ? '-' : '';
  const absoluto = Math.round(Math.abs(monto));
  const miles = String(absoluto).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${signo}CRC ${miles}`;
}

/** Fecha corta "AAAA-MM-DD" para nombres de archivo PDF descargables. */
export function fechaParaArchivo(fechaIso: string): string {
  const fecha = new Date(fechaIso);
  if (Number.isNaN(fecha.getTime())) {
    return 'sin-fecha';
  }
  const dos = (n: number) => String(n).padStart(2, '0');
  return `${fecha.getFullYear()}-${dos(fecha.getMonth() + 1)}-${dos(fecha.getDate())}`;
}

/** Formatea una calificación promedio con un decimal sobre 5, por ejemplo "4.8 / 5". */
export function formatoCalificacion(promedio: number): string {
  return `${promedio.toFixed(1)} / 5`;
}

/**
 * Formatea una fecha ISO en hora local como "DD/MM/AAAA HH:MM" sin depender de DatePipe (D-39).
 * Devuelve cadena vacía si la fecha es inválida.
 */
export function formatoFechaHora(fechaIso: string): string {
  const fecha = new Date(fechaIso);
  if (Number.isNaN(fecha.getTime())) {
    return '';
  }
  const dos = (n: number) => String(n).padStart(2, '0');
  const dia = dos(fecha.getDate());
  const mes = dos(fecha.getMonth() + 1);
  const anio = fecha.getFullYear();
  const hora = dos(fecha.getHours());
  const min = dos(fecha.getMinutes());
  return `${dia}/${mes}/${anio} ${hora}:${min}`;
}

/**
 * Ordena los platos más vendidos por unidades descendente (desempate por ingresos y nombre)
 * y recorta al Top 10. No modifica el arreglo original.
 */
export function topPlatosMasVendidos(
  filas: readonly PlatoMasVendido[],
  limite = LIMITE_TOP,
): PlatoMasVendido[] {
  return [...filas]
    .sort(
      (a, b) =>
        b.unidadesVendidas - a.unidadesVendidas ||
        b.ingresosTotales - a.ingresosTotales ||
        a.nombre.localeCompare(b.nombre, 'es'),
    )
    .slice(0, limite);
}

/**
 * Ordena los platos por ganancia total descendente (desempate por ganancia unitaria y nombre)
 * y recorta al Top 10. No modifica el arreglo original.
 */
export function topPlatosMasGanancia(
  filas: readonly PlatoMasGanancia[],
  limite = LIMITE_TOP,
): PlatoMasGanancia[] {
  return [...filas]
    .sort(
      (a, b) =>
        b.gananciaTotal - a.gananciaTotal ||
        b.gananciaUnitaria - a.gananciaUnitaria ||
        a.nombre.localeCompare(b.nombre, 'es'),
    )
    .slice(0, limite);
}

/**
 * Ordena los platos por calificación promedio descendente (desempate por cantidad de reseñas y nombre)
 * y recorta al Top 10. No modifica el arreglo original.
 */
export function topPlatosMejorFeedback(
  filas: readonly PlatoMejorFeedback[],
  limite = LIMITE_TOP,
): PlatoMejorFeedback[] {
  return [...filas]
    .sort(
      (a, b) =>
        b.calificacionPromedio - a.calificacionPromedio ||
        b.cantidadResenas - a.cantidadResenas ||
        a.nombre.localeCompare(b.nombre, 'es'),
    )
    .slice(0, limite);
}

/**
 * Ordena los clientes por cantidad de órdenes descendente (desempate por monto gastado y nombre)
 * y recorta al Top 10. No modifica el arreglo original.
 */
export function topClientesMasOrdenes(
  filas: readonly ClienteMasOrdenes[],
  limite = LIMITE_TOP,
): ClienteMasOrdenes[] {
  return [...filas]
    .sort(
      (a, b) =>
        b.cantidadOrdenes - a.cantidadOrdenes ||
        b.montoTotalGastado - a.montoTotalGastado ||
        a.nombreCompleto.localeCompare(b.nombreCompleto, 'es'),
    )
    .slice(0, limite);
}
