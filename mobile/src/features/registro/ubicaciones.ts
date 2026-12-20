interface CantonPrueba {
  nombre: string;
  distritos: readonly string[];
}

interface ProvinciaPrueba {
  nombre: string;
  cantones: readonly CantonPrueba[];
}

/** Catálogo de prueba del Sprint 1. El API proporcionará el catálogo completo. */
export const provincias: readonly ProvinciaPrueba[] = [
  { nombre: 'San José', cantones: [
    { nombre: 'San José', distritos: ['Carmen', 'Merced', 'Hospital'] },
    { nombre: 'Escazú', distritos: ['Escazú', 'San Antonio', 'San Rafael'] },
  ] },
  { nombre: 'Alajuela', cantones: [
    { nombre: 'Alajuela', distritos: ['Alajuela', 'San José', 'Carrizal'] },
    { nombre: 'San Ramón', distritos: ['San Ramón', 'Santiago'] },
  ] },
  { nombre: 'Cartago', cantones: [
    { nombre: 'Cartago', distritos: ['Oriental', 'Occidental', 'Dulce Nombre'] },
    { nombre: 'La Unión', distritos: ['Tres Ríos', 'San Diego'] },
  ] },
  { nombre: 'Heredia', cantones: [
    { nombre: 'Heredia', distritos: ['Heredia', 'Mercedes'] },
    { nombre: 'Santo Domingo', distritos: ['Santo Domingo', 'San Vicente'] },
  ] },
  { nombre: 'Guanacaste', cantones: [
    { nombre: 'Liberia', distritos: ['Liberia', 'Cañas Dulces'] },
    { nombre: 'Nicoya', distritos: ['Nicoya', 'Mansión'] },
  ] },
  { nombre: 'Puntarenas', cantones: [
    { nombre: 'Puntarenas', distritos: ['Puntarenas', 'Barranca'] },
    { nombre: 'Esparza', distritos: ['Espíritu Santo', 'San Juan'] },
  ] },
  { nombre: 'Limón', cantones: [
    { nombre: 'Limón', distritos: ['Limón', 'Valle La Estrella'] },
    { nombre: 'Pococí', distritos: ['Guápiles', 'Jiménez'] },
  ] },
];
