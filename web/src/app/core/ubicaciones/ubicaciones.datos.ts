import { Canton, Distrito, Provincia, Ubicacion } from './ubicaciones.models';

/**
 * Catálogos de Provincia, Cantón y Distrito de Costa Rica (modelo conceptual v3).
 * Compartidos entre Administración (Restaurantes en US04 y Empleados en US05) para garantizar
 * selección desde lista en cascada y nunca texto libre.
 */

export const PROVINCIAS_CR: readonly Provincia[] = [
  { idProvincia: 1, nombre: 'San José' },
  { idProvincia: 2, nombre: 'Alajuela' },
  { idProvincia: 3, nombre: 'Cartago' },
  { idProvincia: 4, nombre: 'Heredia' },
  { idProvincia: 5, nombre: 'Guanacaste' },
  { idProvincia: 6, nombre: 'Puntarenas' },
  { idProvincia: 7, nombre: 'Limón' },
];

export const CANTONES_CR: readonly Canton[] = [
  // San José
  { idCanton: 101, idProvincia: 1, nombre: 'San José' },
  { idCanton: 102, idProvincia: 1, nombre: 'Escazú' },
  { idCanton: 115, idProvincia: 1, nombre: 'Montes de Oca' },
  { idCanton: 118, idProvincia: 1, nombre: 'Curridabat' },
  // Alajuela
  { idCanton: 201, idProvincia: 2, nombre: 'Alajuela' },
  { idCanton: 202, idProvincia: 2, nombre: 'San Ramón' },
  { idCanton: 203, idProvincia: 2, nombre: 'Grecia' },
  // Cartago
  { idCanton: 301, idProvincia: 3, nombre: 'Cartago' },
  { idCanton: 302, idProvincia: 3, nombre: 'Paraíso' },
  { idCanton: 303, idProvincia: 3, nombre: 'La Unión' },
  // Heredia
  { idCanton: 401, idProvincia: 4, nombre: 'Heredia' },
  { idCanton: 407, idProvincia: 4, nombre: 'Belén' },
  { idCanton: 408, idProvincia: 4, nombre: 'Flores' },
  // Guanacaste
  { idCanton: 501, idProvincia: 5, nombre: 'Liberia' },
  { idCanton: 502, idProvincia: 5, nombre: 'Nicoya' },
  { idCanton: 503, idProvincia: 5, nombre: 'Santa Cruz' },
  // Puntarenas
  { idCanton: 601, idProvincia: 6, nombre: 'Puntarenas' },
  { idCanton: 602, idProvincia: 6, nombre: 'Esparza' },
  { idCanton: 611, idProvincia: 6, nombre: 'Garabito' },
  // Limón
  { idCanton: 701, idProvincia: 7, nombre: 'Limón' },
  { idCanton: 702, idProvincia: 7, nombre: 'Pococí' },
  { idCanton: 703, idProvincia: 7, nombre: 'Siquirres' },
];

export const DISTRITOS_CR: readonly Distrito[] = [
  // San José - San José
  { idDistrito: 10101, idCanton: 101, nombre: 'Carmen' },
  { idDistrito: 10102, idCanton: 101, nombre: 'Merced' },
  { idDistrito: 10104, idCanton: 101, nombre: 'Catedral' },
  // San José - Escazú
  { idDistrito: 10201, idCanton: 102, nombre: 'Escazú' },
  { idDistrito: 10203, idCanton: 102, nombre: 'San Rafael' },
  // San José - Montes de Oca
  { idDistrito: 11501, idCanton: 115, nombre: 'San Pedro' },
  { idDistrito: 11502, idCanton: 115, nombre: 'Sabanilla' },
  // San José - Curridabat
  { idDistrito: 11801, idCanton: 118, nombre: 'Curridabat' },
  { idDistrito: 11803, idCanton: 118, nombre: 'Sánchez' },
  // Alajuela - Alajuela
  { idDistrito: 20101, idCanton: 201, nombre: 'Alajuela' },
  { idDistrito: 20102, idCanton: 201, nombre: 'San José' },
  // Alajuela - San Ramón
  { idDistrito: 20201, idCanton: 202, nombre: 'San Ramón' },
  { idDistrito: 20202, idCanton: 202, nombre: 'Santiago' },
  // Alajuela - Grecia
  { idDistrito: 20301, idCanton: 203, nombre: 'Grecia' },
  { idDistrito: 20302, idCanton: 203, nombre: 'San Isidro' },
  // Cartago - Cartago
  { idDistrito: 30101, idCanton: 301, nombre: 'Oriental' },
  { idDistrito: 30102, idCanton: 301, nombre: 'Occidental' },
  { idDistrito: 30104, idCanton: 301, nombre: 'San Nicolás' },
  { idDistrito: 30106, idCanton: 301, nombre: 'Guadalupe' },
  // Cartago - Paraíso
  { idDistrito: 30201, idCanton: 302, nombre: 'Paraíso' },
  { idDistrito: 30203, idCanton: 302, nombre: 'Orosi' },
  // Cartago - La Unión
  { idDistrito: 30301, idCanton: 303, nombre: 'Tres Ríos' },
  { idDistrito: 30302, idCanton: 303, nombre: 'San Diego' },
  // Heredia - Heredia
  { idDistrito: 40101, idCanton: 401, nombre: 'Heredia' },
  { idDistrito: 40102, idCanton: 401, nombre: 'Mercedes' },
  { idDistrito: 40103, idCanton: 401, nombre: 'San Francisco' },
  // Heredia - Belén
  { idDistrito: 40701, idCanton: 407, nombre: 'San Antonio' },
  { idDistrito: 40702, idCanton: 407, nombre: 'La Ribera' },
  // Heredia - Flores
  { idDistrito: 40801, idCanton: 408, nombre: 'San Joaquín' },
  { idDistrito: 40802, idCanton: 408, nombre: 'Barrantes' },
  // Guanacaste - Liberia
  { idDistrito: 50101, idCanton: 501, nombre: 'Liberia' },
  { idDistrito: 50102, idCanton: 501, nombre: 'Cañas Dulces' },
  // Guanacaste - Nicoya
  { idDistrito: 50201, idCanton: 502, nombre: 'Nicoya' },
  { idDistrito: 50202, idCanton: 502, nombre: 'Mansión' },
  // Guanacaste - Santa Cruz
  { idDistrito: 50301, idCanton: 503, nombre: 'Santa Cruz' },
  { idDistrito: 50304, idCanton: 503, nombre: 'Tamarindo' },
  // Puntarenas - Puntarenas
  { idDistrito: 60101, idCanton: 601, nombre: 'Puntarenas' },
  { idDistrito: 60108, idCanton: 601, nombre: 'Barranca' },
  // Puntarenas - Esparza
  { idDistrito: 60201, idCanton: 602, nombre: 'Espíritu Santo' },
  { idDistrito: 60202, idCanton: 602, nombre: 'San Juan Grande' },
  // Puntarenas - Garabito
  { idDistrito: 61101, idCanton: 611, nombre: 'Jacó' },
  { idDistrito: 61102, idCanton: 611, nombre: 'Tárcoles' },
  // Limón - Limón
  { idDistrito: 70101, idCanton: 701, nombre: 'Limón' },
  { idDistrito: 70102, idCanton: 701, nombre: 'Valle La Estrella' },
  // Limón - Pococí
  { idDistrito: 70201, idCanton: 702, nombre: 'Guápiles' },
  { idDistrito: 70202, idCanton: 702, nombre: 'Jiménez' },
  // Limón - Siquirres
  { idDistrito: 70301, idCanton: 703, nombre: 'Siquirres' },
  { idDistrito: 70302, idCanton: 703, nombre: 'Pacuarito' },
];

/** Devuelve los cantones que pertenecen a la provincia indicada. */
export function cantonesDeProvincia(idProvincia: number): Canton[] {
  return CANTONES_CR.filter((c) => c.idProvincia === idProvincia);
}

/** Devuelve los distritos que pertenecen al cantón indicado. */
export function distritosDeCanton(idCanton: number): Distrito[] {
  return DISTRITOS_CR.filter((d) => d.idCanton === idCanton);
}

/**
 * Valida que provincia, cantón y distrito existan y sean consistentes en jerarquía,
 * devolviendo la Ubicacion completa o `null` si la combinación no es válida.
 */
export function resolverUbicacion(
  idProvincia: number,
  idCanton: number,
  idDistrito: number,
): Ubicacion | null {
  const provincia = PROVINCIAS_CR.find((p) => p.idProvincia === idProvincia);
  if (!provincia) {
    return null;
  }
  const canton = CANTONES_CR.find(
    (c) => c.idCanton === idCanton && c.idProvincia === provincia.idProvincia,
  );
  if (!canton) {
    return null;
  }
  const distrito = DISTRITOS_CR.find(
    (d) => d.idDistrito === idDistrito && d.idCanton === canton.idCanton,
  );
  if (!distrito) {
    return null;
  }
  return {
    idProvincia: provincia.idProvincia,
    provincia: provincia.nombre,
    idCanton: canton.idCanton,
    canton: canton.nombre,
    idDistrito: distrito.idDistrito,
    distrito: distrito.nombre,
  };
}

/** Formato legible de una ubicación: "Cartago, Cartago, Oriental". */
export function formatearUbicacion(ubicacion: Ubicacion): string {
  return `${ubicacion.provincia}, ${ubicacion.canton}, ${ubicacion.distrito}`;
}
