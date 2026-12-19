import { OpcionMenu } from './menu.models';

const COLONES = new Intl.NumberFormat('es-CR', {
  style: 'currency',
  currency: 'CRC',
  maximumFractionDigits: 0,
});

/** Formato de colones costarricenses, sin decimales (p. ej. "₡4 200"). */
export function formatoColones(monto: number): string {
  return COLONES.format(monto);
}

/** Ganancia por unidad (precio − costo). Es la base del reporte "Top 10 platos con más ganancia". */
export function ganancia(opcion: Pick<OpcionMenu, 'costo' | 'precio'>): number {
  return opcion.precio - opcion.costo;
}

/** Predeterminados primero; dentro de cada grupo, por nombre en orden alfabético. */
export function ordenarMenu(opciones: readonly OpcionMenu[]): OpcionMenu[] {
  return [...opciones].sort(
    (a, b) =>
      Number(b.esPredeterminado) - Number(a.esPredeterminado) ||
      a.nombre.localeCompare(b.nombre, 'es'),
  );
}
