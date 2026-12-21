import { resolverUbicacion } from '../../../core/ubicaciones/ubicaciones.datos';
import { Empleado } from './empleados.models';

/**
 * Datos de prueba de Empleados y su asignación a restaurantes (US05, AB#75).
 * Coherentes con los usuarios de prueba de Auth (1, 2, 3), los chefs de US07/US08 (3, 4)
 * y los gerentes ADMIN de US04 (2, 10, 11, 12, 13).
 */

function residencia(idProvincia: number, idCanton: number, idDistrito: number) {
  const ub = resolverUbicacion(idProvincia, idCanton, idDistrito);
  if (!ub) {
    throw new Error(`Residencia de prueba inválida: ${idProvincia}/${idCanton}/${idDistrito}`);
  }
  return ub;
}

/** Crea una copia fresca de los empleados de prueba. */
export function crearEmpleadosDePrueba(): Empleado[] {
  return [
    {
      idEmpleado: 1,
      nombre1: 'Esteban',
      nombre2: 'José',
      apellido1: 'Arias',
      apellido2: 'Monge',
      fechaNacimiento: '1984-05-12',
      residencia: residencia(3, 301, 30101), // Cartago, Cartago, Oriental
      salario: 1850000,
      rol: 'DUENO',
      correo: 'dueno@resttec.test',
      telefonos: ['8810-0001'],
      idRestaurante: null,
    },
    {
      idEmpleado: 2,
      nombre1: 'Ricardo',
      nombre2: null,
      apellido1: 'Solís',
      apellido2: 'Mora',
      fechaNacimiento: '1989-08-22',
      residencia: residencia(3, 301, 30102), // Cartago, Cartago, Occidental
      salario: 980000,
      rol: 'ADMIN',
      correo: 'admin@resttec.test',
      telefonos: ['8821-1002', '2551-1002'],
      idRestaurante: 1, // RestTEC Cartago Centro
    },
    {
      idEmpleado: 3,
      nombre1: 'María',
      nombre2: 'Elena',
      apellido1: 'Fernández',
      apellido2: 'Vargas',
      fechaNacimiento: '1993-02-14',
      residencia: residencia(3, 302, 30201), // Cartago, Paraíso, Paraíso
      salario: 720000,
      rol: 'CHEF',
      correo: 'chef@resttec.test',
      telefonos: ['8833-2003'],
      idRestaurante: 1, // RestTEC Cartago Centro
    },
    {
      idEmpleado: 4,
      nombre1: 'Carlos',
      nombre2: null,
      apellido1: 'Solano',
      apellido2: 'Quesada',
      fechaNacimiento: '1991-11-03',
      residencia: residencia(3, 303, 30301), // Cartago, La Unión, Tres Ríos
      salario: 740000,
      rol: 'CHEF',
      correo: 'csolano@resttec.test',
      telefonos: ['8844-2004'],
      idRestaurante: 1, // RestTEC Cartago Centro
    },
    {
      idEmpleado: 10,
      nombre1: 'Patricia',
      nombre2: null,
      apellido1: 'Vega',
      apellido2: 'Brenes',
      fechaNacimiento: '1988-07-19',
      residencia: residencia(1, 115, 11501), // San José, Montes de Oca, San Pedro
      salario: 950000,
      rol: 'ADMIN',
      correo: 'pvega@resttec.test',
      telefonos: ['8810-3010'],
      idRestaurante: 2, // RestTEC San Pedro
    },
    {
      idEmpleado: 11,
      nombre1: 'Luis',
      nombre2: 'Diego',
      apellido1: 'Araya',
      apellido2: 'Castro',
      fechaNacimiento: '1990-04-08',
      residencia: residencia(4, 401, 40101), // Heredia, Heredia, Heredia
      salario: 920000,
      rol: 'ADMIN',
      correo: 'laraya@resttec.test',
      telefonos: ['8811-3011'],
      idRestaurante: 3, // RestTEC Heredia Centro
    },
    {
      idEmpleado: 12,
      nombre1: 'Fernanda',
      nombre2: null,
      apellido1: 'Cordero',
      apellido2: 'Salas',
      fechaNacimiento: '1992-09-27',
      residencia: residencia(2, 201, 20101), // Alajuela, Alajuela, Alajuela
      salario: 930000,
      rol: 'ADMIN',
      correo: 'fcordero@resttec.test',
      telefonos: ['8812-3012'],
      idRestaurante: 4, // RestTEC Alajuela Plaza
    },
    {
      idEmpleado: 13,
      nombre1: 'Mauricio',
      nombre2: null,
      apellido1: 'Chacón',
      apellido2: 'Quirós',
      fechaNacimiento: '1987-01-30',
      residencia: residencia(1, 118, 11801), // San José, Curridabat, Curridabat
      salario: 910000,
      rol: 'ADMIN',
      correo: 'mchacon@resttec.test',
      telefonos: ['8813-3013'],
      idRestaurante: null, // Sin asignar
    },
    {
      idEmpleado: 15,
      nombre1: 'Sofía',
      nombre2: null,
      apellido1: 'Méndez',
      apellido2: 'Alpízar',
      fechaNacimiento: '1995-06-15',
      residencia: residencia(1, 102, 10201), // San José, Escazú, Escazú
      salario: 710000,
      rol: 'CHEF',
      correo: 'smendez@resttec.test',
      telefonos: ['8815-4015'],
      idRestaurante: 2, // RestTEC San Pedro
    },
    {
      idEmpleado: 16,
      nombre1: 'Diego',
      nombre2: 'Andrés',
      apellido1: 'Rojas',
      apellido2: 'Umaña',
      fechaNacimiento: '1996-10-05',
      residencia: residencia(4, 407, 40701), // Heredia, Belén, San Antonio
      salario: 690000,
      rol: 'CHEF',
      correo: 'drojas@resttec.test',
      telefonos: ['8816-4016'],
      idRestaurante: null, // Sin asignar
    },
  ];
}
