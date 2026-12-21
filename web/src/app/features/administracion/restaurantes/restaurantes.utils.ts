import { Mesa, Restaurante } from './restaurantes.models';

/** Límites razonables para evitar datos absurdos en los formularios (alineado con D-30). */
export const CAPACIDAD_RESTAURANTE_MIN = 1;
export const CAPACIDAD_RESTAURANTE_MAX = 1000;
export const NUMERO_MESA_MIN = 1;
export const NUMERO_MESA_MAX = 999;
export const CAPACIDAD_MESA_MIN = 1;
export const CAPACIDAD_MESA_MAX = 50;

/** Normaliza texto para comparar nombres o búsquedas sin distinguir tildes ni mayúsculas. */
export function normalizarTexto(texto: string): string {
  return texto
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

/** Limpia un teléfono dejando solo dígitos para detectar duplicados o validar longitud. */
export function soloDigitosTelefono(telefono: string): string {
  return telefono.replace(/\D/g, '');
}

/**
 * Verifica si un teléfono tiene un formato válido (solo dígitos, espacios, guiones o `+` inicial,
 * y entre 8 y 15 dígitos, acorde con teléfonos de Costa Rica de 8 dígitos e internacionales).
 */
export function esTelefonoValido(telefono: string): boolean {
  const limpio = telefono.trim();
  if (!/^\+?[\d\s-]+$/.test(limpio)) {
    return false;
  }
  const digitos = soloDigitosTelefono(limpio);
  return digitos.length >= 8 && digitos.length <= 15;
}

/** Suma de la capacidad de todas las mesas de un restaurante. */
export function capacidadEnMesas(mesas: readonly Mesa[]): number {
  return mesas.reduce((suma, m) => suma + m.capacidad, 0);
}

/** Cantidad de mesas actualmente ocupadas en un restaurante. */
export function mesasOcupadas(mesas: readonly Mesa[]): number {
  return mesas.filter((m) => m.ocupado).length;
}

/** Ordena restaurantes alfabéticamente por nombre en español sin mutar el arreglo original. */
export function ordenarRestaurantes(restaurantes: readonly Restaurante[]): Restaurante[] {
  return [...restaurantes].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
}

/** Ordena mesas por número ascendente sin mutar el arreglo original. */
export function ordenarMesas(mesas: readonly Mesa[]): Mesa[] {
  return [...mesas].sort((a, b) => a.numero - b.numero);
}
