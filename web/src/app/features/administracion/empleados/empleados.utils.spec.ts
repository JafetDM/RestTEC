import {
  esCorreoValido,
  esMayorDeEdad,
  formatoColones,
  formatoFechaNacimiento,
  nombreCompletoEmpleado,
  normalizarCorreo,
} from './empleados.utils';

describe('empleados.utils', () => {
  it('arma el nombre completo omitiendo nombre2 cuando es nulo o vacío', () => {
    expect(
      nombreCompletoEmpleado({
        nombre1: 'María',
        nombre2: 'Elena',
        apellido1: 'Fernández',
        apellido2: 'Vargas',
      }),
    ).toBe('María Elena Fernández Vargas');

    expect(
      nombreCompletoEmpleado({
        nombre1: 'Carlos',
        nombre2: null,
        apellido1: 'Solano',
        apellido2: 'Quesada',
      }),
    ).toBe('Carlos Solano Quesada');
  });

  it('valida y normaliza correos electrónicos y formatea colones y fechas', () => {
    expect(normalizarCorreo('  Chef@RestTEC.TEST ')).toBe('chef@resttec.test');
    expect(esCorreoValido('chef@resttec.test')).toBe(true);
    expect(esCorreoValido('correo-invalido')).toBe(false);
    expect(formatoColones(750000)).toContain('750');
    expect(formatoFechaNacimiento('1993-02-14')).toBe('14/02/1993');
    expect(formatoFechaNacimiento('invalida')).toBe('');
  });

  it('verifica mayoría de edad y fechas inexistentes en calendario', () => {
    const referencia = new Date(2026, 11, 20); // 20 dic 2026
    expect(esMayorDeEdad('2008-12-20', referencia)).toBe(true);
    expect(esMayorDeEdad('2008-12-21', referencia)).toBe(false);
    expect(esMayorDeEdad('2000-02-31', referencia)).toBe(false);
  });
});
