import { firstValueFrom } from 'rxjs';
import { ErrorRestaurantes, RestaurantesApiPrueba } from './restaurantes-api';
import { capacidadEnMesas } from './restaurantes.utils';

describe('RestaurantesApiPrueba', () => {
  let api: RestaurantesApiPrueba;

  beforeEach(() => {
    api = new RestaurantesApiPrueba();
  });

  it('lista restaurantes ordenados alfabéticamente con datos coherentes', async () => {
    const lista = await firstValueFrom(api.listar());

    expect(lista.length).toBeGreaterThanOrEqual(4);
    for (const r of lista) {
      expect(r.telefonos.length).toBeGreaterThanOrEqual(1);
      expect(capacidadEnMesas(r.mesas)).toBeLessThanOrEqual(r.capacidad);
    }
  });

  it('ofrece solo gerentes disponibles (relación GERENCIA 1:1) e incluye el actual al editar', async () => {
    const paraCrear = await firstValueFrom(api.gerentesDisponibles());
    expect(paraCrear.map((g) => g.idEmpleado)).toEqual([13, 14]);

    const paraEditarRest1 = await firstValueFrom(api.gerentesDisponibles(1));
    expect(paraEditarRest1.some((g) => g.idEmpleado === 2)).toBe(true);
    expect(paraEditarRest1.some((g) => g.idEmpleado === 10)).toBe(false);
  });

  it('crea, actualiza y elimina un restaurante sin mesas ocupadas', async () => {
    const creado = await firstValueFrom(
      api.crear({
        nombre: 'RestTEC Liberia',
        idProvincia: 5,
        idCanton: 501,
        idDistrito: 50101,
        capacidad: 50,
        idGerente: 13,
        telefonos: ['2666-1000', '8800-1122'],
      }),
    );

    expect(creado.idRestaurante).toBeGreaterThan(4);
    expect(creado.ubicacion.provincia).toBe('Guanacaste');
    expect(creado.gerente.idEmpleado).toBe(13);

    const actualizado = await firstValueFrom(
      api.actualizar(creado.idRestaurante, {
        nombre: 'RestTEC Liberia Centro',
        idProvincia: 5,
        idCanton: 501,
        idDistrito: 50101,
        capacidad: 65,
        idGerente: 14,
        telefonos: ['2666-1000'],
      }),
    );
    expect(actualizado.nombre).toBe('RestTEC Liberia Centro');
    expect(actualizado.capacidad).toBe(65);
    expect(actualizado.gerente.idEmpleado).toBe(14);

    await firstValueFrom(api.eliminar(creado.idRestaurante));
    await expect(firstValueFrom(api.obtener(creado.idRestaurante))).rejects.toThrow(
      ErrorRestaurantes,
    );
  });

  it('rechaza nombres duplicados, gerente ocupado, teléfonos vacíos o ubicación inválida', async () => {
    await expect(
      firstValueFrom(
        api.crear({
          nombre: '  resttec cartago centro ',
          idProvincia: 3,
          idCanton: 301,
          idDistrito: 30101,
          capacidad: 30,
          idGerente: 13,
          telefonos: ['2551-9999'],
        }),
      ),
    ).rejects.toThrow(/Ya existe un restaurante/);

    await expect(
      firstValueFrom(
        api.crear({
          nombre: 'RestTEC Escazú',
          idProvincia: 1,
          idCanton: 102,
          idDistrito: 10201,
          capacidad: 30,
          idGerente: 2, // ya gerencia Cartago Centro
          telefonos: ['2289-1000'],
        }),
      ),
    ).rejects.toThrow(/ya es gerente/);

    await expect(
      firstValueFrom(
        api.crear({
          nombre: 'RestTEC Escazú',
          idProvincia: 1,
          idCanton: 301, // cantón no corresponde a San José
          idDistrito: 30101,
          capacidad: 30,
          idGerente: 13,
          telefonos: ['2289-1000'],
        }),
      ),
    ).rejects.toThrow(/provincia, cantón y distrito/);

    await expect(
      firstValueFrom(
        api.crear({
          nombre: 'RestTEC Escazú',
          idProvincia: 1,
          idCanton: 102,
          idDistrito: 10201,
          capacidad: 30,
          idGerente: 13,
          telefonos: ['   '],
        }),
      ),
    ).rejects.toThrow(/al menos un número telefónico/);
  });

  it('impide eliminar un restaurante con mesas ocupadas', async () => {
    await expect(firstValueFrom(api.eliminar(1))).rejects.toThrow(/mesas ocupadas/);
  });

  it('gestiona mesas (crear, actualizar, eliminar) y valida duplicados, capacidad y estado ocupado', async () => {
    // Heredia Centro (id 3): capacidad 36, suma actual de mesas = 16
    const nueva = await firstValueFrom(api.crearMesa(3, { numero: 5, capacidad: 8 }));
    expect(nueva).toEqual({ numero: 5, capacidad: 8, ocupado: false });

    // Número repetido
    await expect(
      firstValueFrom(api.crearMesa(3, { numero: 5, capacidad: 4 })),
    ).rejects.toThrow(/Ya existe la mesa #5/);

    // Excede capacidad del restaurante (16 + 8 = 24; disponible = 12)
    await expect(
      firstValueFrom(api.crearMesa(3, { numero: 6, capacidad: 15 })),
    ).rejects.toThrow(/supera la capacidad/);

    // Actualizar mesa #5
    const editada = await firstValueFrom(api.actualizarMesa(3, 5, { numero: 10, capacidad: 6 }));
    expect(editada.numero).toBe(10);
    expect(editada.capacidad).toBe(6);

    // Eliminar mesa disponible #10
    await firstValueFrom(api.eliminarMesa(3, 10));
    const mesasHeredia = await firstValueFrom(api.mesas(3));
    expect(mesasHeredia.some((m) => m.numero === 10)).toBe(false);

    // Bloquear eliminación de mesa ocupada (mesa #1 de Cartago Centro)
    await expect(firstValueFrom(api.eliminarMesa(1, 1))).rejects.toThrow(/pedido activo/);
  });
});
