import { resolverUbicacion } from '../../../core/ubicaciones/ubicaciones.datos';
import { GerenteResumen, Restaurante } from './restaurantes.models';

/**
 * Datos de prueba de la Vista Administración – Restaurantes y Mesas (US04, AB#70).
 *
 * El restaurante 1 ("RestTEC Cartago Centro") coincide en nombre, ubicación, teléfono
 * y mesas (#1 a #9) con los datos de prueba de pedidos y reportes (D-44).
 * Se incluyen 6 gerentes con rol ADMIN (4 asignados y 2 libres para crear restaurantes nuevos).
 */

export const GERENTES_PRUEBA: readonly GerenteResumen[] = [
  { idEmpleado: 2, nombreCompleto: 'Ricardo Solís Mora', correo: 'admin@resttec.test' },
  { idEmpleado: 10, nombreCompleto: 'Patricia Vega Brenes', correo: 'pvega@resttec.test' },
  { idEmpleado: 11, nombreCompleto: 'Luis Diego Araya Castro', correo: 'laraya@resttec.test' },
  { idEmpleado: 12, nombreCompleto: 'Fernanda Cordero Salas', correo: 'fcordero@resttec.test' },
  { idEmpleado: 13, nombreCompleto: 'Mauricio Chacón Quirós', correo: 'mchacon@resttec.test' },
  { idEmpleado: 14, nombreCompleto: 'Andrea Villalobos Méndez', correo: 'avillalobos@resttec.test' },
];

function ubicacionObligatoria(idProvincia: number, idCanton: number, idDistrito: number) {
  const ub = resolverUbicacion(idProvincia, idCanton, idDistrito);
  if (!ub) {
    throw new Error(`Ubicación de prueba inválida: ${idProvincia}/${idCanton}/${idDistrito}`);
  }
  return ub;
}

function gerenteObligatorio(idEmpleado: number): GerenteResumen {
  const gerente = GERENTES_PRUEBA.find((g) => g.idEmpleado === idEmpleado);
  if (!gerente) {
    throw new Error(`Gerente de prueba inexistente: ${idEmpleado}`);
  }
  return { ...gerente };
}

/** Crea una copia fresca de los restaurantes de prueba con sus mesas. */
export function crearRestaurantesDePrueba(): Restaurante[] {
  return [
    {
      idRestaurante: 1,
      nombre: 'RestTEC Cartago Centro',
      ubicacion: ubicacionObligatoria(3, 301, 30101), // Cartago, Cartago, Oriental
      capacidad: 60,
      gerente: gerenteObligatorio(2),
      telefonos: ['2551-0000', '2551-0001'],
      mesas: [
        { numero: 1, capacidad: 2, ocupado: true },
        { numero: 2, capacidad: 4, ocupado: true },
        { numero: 3, capacidad: 4, ocupado: true },
        { numero: 4, capacidad: 4, ocupado: true },
        { numero: 5, capacidad: 4, ocupado: true },
        { numero: 6, capacidad: 4, ocupado: false },
        { numero: 7, capacidad: 6, ocupado: true },
        { numero: 8, capacidad: 6, ocupado: true },
        { numero: 9, capacidad: 6, ocupado: true },
      ],
    },
    {
      idRestaurante: 2,
      nombre: 'RestTEC San Pedro',
      ubicacion: ubicacionObligatoria(1, 115, 11501), // San José, Montes de Oca, San Pedro
      capacidad: 48,
      gerente: gerenteObligatorio(10),
      telefonos: ['2253-1400'],
      mesas: [
        { numero: 1, capacidad: 4, ocupado: true },
        { numero: 2, capacidad: 4, ocupado: false },
        { numero: 3, capacidad: 6, ocupado: false },
        { numero: 4, capacidad: 6, ocupado: true },
        { numero: 5, capacidad: 8, ocupado: false },
      ],
    },
    {
      idRestaurante: 3,
      nombre: 'RestTEC Heredia Centro',
      ubicacion: ubicacionObligatoria(4, 401, 40101), // Heredia, Heredia, Heredia
      capacidad: 36,
      gerente: gerenteObligatorio(11),
      telefonos: ['2237-4500'],
      mesas: [
        { numero: 1, capacidad: 2, ocupado: false },
        { numero: 2, capacidad: 4, ocupado: false },
        { numero: 3, capacidad: 4, ocupado: false },
        { numero: 4, capacidad: 6, ocupado: false },
      ],
    },
    {
      idRestaurante: 4,
      nombre: 'RestTEC Alajuela Plaza',
      ubicacion: ubicacionObligatoria(2, 201, 20101), // Alajuela, Alajuela, Alajuela
      capacidad: 40,
      gerente: gerenteObligatorio(12),
      telefonos: ['2441-8800', '8812-3456'],
      mesas: [
        { numero: 1, capacidad: 4, ocupado: false },
        { numero: 2, capacidad: 4, ocupado: false },
        { numero: 3, capacidad: 6, ocupado: false },
      ],
    },
  ];
}
