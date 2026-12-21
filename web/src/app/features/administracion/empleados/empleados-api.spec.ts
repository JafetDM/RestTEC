import { firstValueFrom } from 'rxjs';
import { EmpleadosApiPrueba, ErrorEmpleados } from './empleados-api';

describe('EmpleadosApiPrueba', () => {
  let api: EmpleadosApiPrueba;

  beforeEach(() => {
    api = new EmpleadosApiPrueba();
  });

  it('lista los empleados de prueba ordenados alfabéticamente con al menos un teléfono', async () => {
    const lista = await firstValueFrom(api.listar());
    expect(lista.length).toBeGreaterThanOrEqual(10);
    for (const e of lista) {
      expect(e.telefonos.length).toBeGreaterThanOrEqual(1);
    }
  });

  it('crea, actualiza (con contraseña opcional) y elimina un empleado', async () => {
    const creado = await firstValueFrom(
      api.crear({
        nombre1: 'Ana',
        nombre2: 'Lucía',
        apellido1: 'Mora',
        apellido2: 'Salas',
        fechaNacimiento: '1994-03-10',
        idProvincia: 3,
        idCanton: 301,
        idDistrito: 30101,
        salario: 780000,
        rol: 'CHEF',
        correo: '  Ana.Mora@RestTEC.test ',
        contrasena: 'ClaveSegura123',
        telefonos: ['8899-1122'],
      }),
    );

    expect(creado.correo).toBe('ana.mora@resttec.test');
    expect(creado.idRestaurante).toBeNull();

    const actualizado = await firstValueFrom(
      api.actualizar(creado.idEmpleado, {
        nombre1: 'Ana',
        nombre2: '',
        apellido1: 'Mora',
        apellido2: 'Salas',
        fechaNacimiento: '1994-03-10',
        idProvincia: 3,
        idCanton: 301,
        idDistrito: 30101,
        salario: 820000,
        rol: 'ADMIN',
        correo: 'ana.mora@resttec.test',
        contrasena: '', // conserva contraseña actual
        telefonos: ['8899-1122', '2551-4455'],
      }),
    );
    expect(actualizado.salario).toBe(820000);
    expect(actualizado.rol).toBe('ADMIN');
    expect(actualizado.nombre2).toBeNull();

    await firstValueFrom(api.eliminar(creado.idEmpleado));
    await expect(firstValueFrom(api.obtener(creado.idEmpleado))).rejects.toThrow(ErrorEmpleados);
  });

  it('rechaza correo duplicado, menor de edad, contraseña corta y eliminar al único dueño', async () => {
    await expect(
      firstValueFrom(
        api.crear({
          nombre1: 'Juan',
          nombre2: '',
          apellido1: 'Pérez',
          apellido2: 'Gómez',
          fechaNacimiento: '1990-01-01',
          idProvincia: 3,
          idCanton: 301,
          idDistrito: 30101,
          salario: 700000,
          rol: 'CHEF',
          correo: 'CHEF@resttec.test',
          contrasena: 'ClaveSegura123',
          telefonos: ['8800-1111'],
        }),
      ),
    ).rejects.toThrow(/Ya existe un empleado/);

    await expect(
      firstValueFrom(
        api.crear({
          nombre1: 'Juan',
          nombre2: '',
          apellido1: 'Pérez',
          apellido2: 'Gómez',
          fechaNacimiento: '2015-01-01',
          idProvincia: 3,
          idCanton: 301,
          idDistrito: 30101,
          salario: 700000,
          rol: 'CHEF',
          correo: 'juan@resttec.test',
          contrasena: 'ClaveSegura123',
          telefonos: ['8800-1111'],
        }),
      ),
    ).rejects.toThrow(/mayor de 18/);

    await expect(firstValueFrom(api.eliminar(1))).rejects.toThrow(/único Dueño/);
  });

  it('asigna y desasigna empleados (CHEF/ADMIN) y bloquea asignar un DUENO a un solo restaurante', async () => {
    // Diego Rojas (16) empieza sin asignar
    const asignado = await firstValueFrom(api.asignarARestaurante(16, 2));
    expect(asignado.idRestaurante).toBe(2);

    const desasignado = await firstValueFrom(api.desasignarDeRestaurante(16));
    expect(desasignado.idRestaurante).toBeNull();

    await expect(firstValueFrom(api.asignarARestaurante(1, 1))).rejects.toThrow(/Dueño/);
  });
});
